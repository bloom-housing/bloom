import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LanguagesEnum, Prisma } from '@prisma/client';
import { validate } from 'class-validator';
import { PrismaService } from './prisma.service';
import { PermissionService } from './permission.service';
import { User } from '../dtos/users/user.dto';
import { JurisdictionContent } from '../dtos/jurisdiction-content/jurisdiction-content.dto';
import { JurisdictionContentFields } from '../dtos/jurisdiction-content/jurisdiction-content-fields.dto';
import { JurisdictionContentUpdate } from '../dtos/jurisdiction-content/jurisdiction-content-update.dto';
import { mergeContent, MergeableContent } from '../utilities/content-merge';
import {
  stampSourceHashes,
  staleFieldPaths,
} from '../utilities/content-source-hash';
import { brandAssetUrl, isUsableFileId } from '../utilities/brand-asset-url';
import { mapTo } from '../utilities/mapTo';
import { assertSuperAdmin } from '../utilities/assert-super-admin';
import { permissionActions } from '../enums/permissions/permission-actions-enum';
import { ValidationsGroupsEnum } from '../enums/shared/validation-groups-enum';
import { revalidatePublicSite } from '../utilities/revalidate-public-site';

export const CONTENT_FIELDS = [
  'footer',
  'faq',
  'resources',
  'disclaimers',
  'contact',
] as const satisfies readonly (keyof MergeableContent &
  keyof Prisma.JurisdictionContentSelect)[];

type ContentField = (typeof CONTENT_FIELDS)[number];

export const CONTENT_SELECT = Object.fromEntries(
  CONTENT_FIELDS.map((field) => [field, true] as const),
) as Record<ContentField, true> satisfies Prisma.JurisdictionContentSelect;

type FooterLogo = { logoSrc?: string; logoFileId?: string };

export const footerLogo = (footer: unknown): FooterLogo | undefined =>
  (footer as { logo?: FooterLogo } | null | undefined)?.logo;

const withLogo = <T extends { footer?: unknown }>(
  row: T,
  logo: FooterLogo,
): T => ({ ...row, footer: { ...(row.footer as object), logo } } as T);

const withLogoSrc = <T extends { footer?: unknown }>(row: T): T => {
  const logo = footerLogo(row.footer);
  if (!logo?.logoFileId) return row;
  return withLogo(row, {
    ...logo,
    logoSrc: brandAssetUrl(logo.logoFileId, 'logo'),
  });
};

export const withoutDerivedLogoSrc = <T extends { footer?: unknown }>(
  row: T,
): T => {
  const logo = footerLogo(row.footer);
  if (!logo?.logoFileId) return row;
  const { logoSrc, ...stored } = logo;
  void logoSrc;
  return withLogo(row, stored);
};

@Injectable()
export class JurisdictionContentService {
  constructor(
    private prisma: PrismaService,
    private readonly permissionService: PermissionService,
    private readonly httpService: HttpService,
  ) {}

  // Public read: the jurisdiction's content for a language
  public async getMergedContent(
    jurisdictionId: string,
    language?: LanguagesEnum,
  ): Promise<JurisdictionContentFields | null> {
    await this.resolveJurisdictionId({ id: jurisdictionId }, jurisdictionId);

    const useLanguage = !!language && language !== LanguagesEnum.en;
    const languages = useLanguage
      ? [LanguagesEnum.en, language]
      : [LanguagesEnum.en];

    const rows = await this.prisma.jurisdictionContent.findMany({
      where: { jurisdictionId, language: { in: languages } },
      select: { language: true, ...CONTENT_SELECT },
    });
    if (!rows.length) {
      return null;
    }

    // Return only the content fields for a language row (not `language`), so the merge folds the
    // documents and nothing else. The logo is resolved per row so a language's own logo wins.
    const contentFor = (lang: LanguagesEnum): MergeableContent => {
      const match = rows.find((row) => row.language === lang);
      return match
        ? withLogoSrc(
            Object.fromEntries(
              CONTENT_FIELDS.map((field) => [field, match[field]] as const),
            ),
          )
        : {};
    };

    const merged = mergeContent(
      contentFor(LanguagesEnum.en),
      useLanguage ? contentFor(language) : undefined,
    );
    const mapped = mapTo(JurisdictionContentFields, merged);
    await this.warnOnShapeMismatch(mapped, jurisdictionId, language);
    return mapped;
  }

  public async getMergedContentByName(
    jurisdictionName: string,
    language?: LanguagesEnum,
  ): Promise<JurisdictionContentFields | null> {
    const jurisdictionId = await this.resolveJurisdictionId(
      { name: jurisdictionName },
      jurisdictionName,
    );
    return this.getMergedContent(jurisdictionId, language);
  }

  // Admin: every content row for the jurisdiction, one per language, for the editor's language list.
  public async listContent(
    jurisdictionId: string,
    user: User,
  ): Promise<JurisdictionContent[]> {
    await this.authorizeJurisdiction(
      user,
      jurisdictionId,
      permissionActions.read,
    );
    const rows = await this.prisma.jurisdictionContent.findMany({
      where: { jurisdictionId },
      orderBy: { language: 'asc' },
    });
    const english = rows.find((row) => row.language === LanguagesEnum.en);
    return mapTo(
      JurisdictionContent,
      rows.map((row) => this.withStaleFields(row, english)),
    );
  }

  // Admin: one language's row
  public async getContent(
    jurisdictionId: string,
    language: LanguagesEnum,
    user: User,
  ): Promise<JurisdictionContent | null> {
    await this.authorizeJurisdiction(
      user,
      jurisdictionId,
      permissionActions.read,
    );
    const row = await this.prisma.jurisdictionContent.findFirst({
      where: { jurisdictionId, language },
    });
    if (!row) {
      return null;
    }
    const english =
      language === LanguagesEnum.en
        ? row
        : await this.prisma.jurisdictionContent.findFirst({
            where: { jurisdictionId, language: LanguagesEnum.en },
          });
    return mapTo(JurisdictionContent, this.withStaleFields(row, english));
  }

  // Admin: upsert one (jurisdiction, language) row
  public async updateContent(
    jurisdictionId: string,
    language: LanguagesEnum,
    dto: JurisdictionContentUpdate,
    user: User,
  ): Promise<JurisdictionContent> {
    await this.authorizeJurisdiction(
      user,
      jurisdictionId,
      permissionActions.update,
    );

    const logoFileId = footerLogo(dto.footer)?.logoFileId;
    if (logoFileId && !isUsableFileId(logoFileId)) {
      throw new BadRequestException(
        `file id ${logoFileId} is not a usable storage key`,
      );
    }

    const where = { jurisdictionId, language };
    const english =
      language === LanguagesEnum.en
        ? null
        : await this.prisma.jurisdictionContent.findFirst({
            where: { jurisdictionId, language: LanguagesEnum.en },
            select: CONTENT_SELECT,
          });
    const storedRow = english
      ? await this.prisma.jurisdictionContent.findFirst({
          where,
          select: CONTENT_SELECT,
        })
      : null;
    const data = this.contentData(
      withoutDerivedLogoSrc(dto),
      english,
      storedRow,
    );

    if (dto.lastUpdatedAt) {
      const result = await this.prisma.jurisdictionContent.updateMany({
        where: { ...where, updatedAt: dto.lastUpdatedAt },
        data,
      });
      if (result.count === 0) {
        // The row either moved since the client read it (a conflict) or was deleted; in the latter
        // case re-create it, treating a concurrent create as a conflict too.
        const exists = await this.prisma.jurisdictionContent.findFirst({
          where,
          select: { id: true },
        });
        if (exists || !(await this.createIfAbsent(where, data))) {
          throw new ConflictException({
            message: 'jurisdictionContentConflict',
          });
        }
      }
    } else if (!(await this.createIfAbsent(where, data))) {
      // No lock sent, but a row already exists: another writer created it first.
      throw new ConflictException({ message: 'jurisdictionContentConflict' });
    }

    const row = await this.prisma.jurisdictionContent.findFirst({ where });
    if (!row) {
      throw new ConflictException({ message: 'jurisdictionContentConflict' });
    }

    await revalidatePublicSite(this.httpService);

    return mapTo(
      JurisdictionContent,
      this.withStaleFields(row, language === LanguagesEnum.en ? row : english),
    );
  }

  // Derived on read rather than stored.
  private withStaleFields(
    row: MergeableContent & Record<string, unknown>,
    english?: MergeableContent | null,
  ) {
    const staleFields = english
      ? CONTENT_FIELDS.flatMap((field) =>
          staleFieldPaths(english[field], row[field]).map(
            (path) => `${field}.${path}`,
          ),
        )
      : [];
    return withLogoSrc({ ...row, staleFields });
  }

  private contentData(
    dto: JurisdictionContentUpdate,
    english?: MergeableContent | null,
    stored?: MergeableContent | null,
  ): Prisma.JurisdictionContentUncheckedUpdateManyInput {
    const asJson = (value: unknown) =>
      value == null
        ? Prisma.DbNull
        : (JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue);
    const confirmedIn = (field: ContentField) =>
      new Set(
        (dto.confirmedSourcePaths ?? [])
          .filter((path) => path.startsWith(`${field}.`))
          .map((path) => path.slice(field.length + 1)),
      );
    const stamped = (field: ContentField) =>
      english
        ? stampSourceHashes(
            english[field],
            dto[field],
            stored?.[field],
            confirmedIn(field),
          )
        : dto[field];
    return Object.fromEntries(
      CONTENT_FIELDS.map((field) => [field, asJson(stamped(field))] as const),
    );
  }

  // Creates the row, returning false if another writer created the same (jurisdiction, language)
  // first
  private async createIfAbsent(
    where: { jurisdictionId: string; language: LanguagesEnum },
    data: Prisma.JurisdictionContentUncheckedUpdateManyInput,
  ): Promise<boolean> {
    try {
      await this.prisma.jurisdictionContent.create({
        data: {
          ...where,
          ...data,
        } as Prisma.JurisdictionContentUncheckedCreateInput,
      });
      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return false;
      }
      throw error;
    }
  }

  private async authorizeJurisdiction(
    user: User,
    jurisdictionId: string,
    action: permissionActions,
  ): Promise<void> {
    assertSuperAdmin(user);
    await this.permissionService.canOrThrow(
      user,
      'jurisdictionContent',
      action,
      {
        jurisdictionId,
      },
    );
    await this.resolveJurisdictionId({ id: jurisdictionId }, jurisdictionId);
  }

  private async resolveJurisdictionId(
    where: Prisma.JurisdictionsWhereInput,
    label: string,
  ): Promise<string> {
    const jurisdiction = await this.prisma.jurisdictions.findFirst({
      where,
      select: { id: true },
    });
    if (!jurisdiction) {
      throw new NotFoundException(
        `jurisdiction ${label} was requested but not found`,
      );
    }
    return jurisdiction.id;
  }

  private async warnOnShapeMismatch(
    content: JurisdictionContentFields,
    jurisdictionId: string,
    language?: LanguagesEnum,
  ): Promise<void> {
    const errors = await validate(content, {
      groups: [ValidationsGroupsEnum.default],
      skipMissingProperties: false,
      forbidUnknownValues: false,
    });
    if (errors.length) {
      console.warn(
        `jurisdiction content for ${jurisdictionId} (${
          language ?? LanguagesEnum.en
        }) does not match the expected shape: ${errors
          .map((error) => error.property)
          .join(', ')}`,
      );
    }
  }
}
