import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';
import { randomUUID } from 'crypto';
import {
  LanguagesEnum,
  NeighborhoodAmenitiesEnum,
  UserRoleEnum,
} from '@prisma/client';
import { JurisdictionUpdate } from '../../../src/dtos/jurisdictions/jurisdiction-update.dto';
import { ValidationsGroupsEnum } from '../../../src/enums/shared/validation-groups-enum';
import { defaultValidationPipeOptions } from '../../../src/utilities/default-validation-pipe-options';

// Mirrors the pipe: skipMissingProperties changes which decorators run on an absent value.
const errorsOf = async (input: unknown) =>
  validate(
    plainToClass(JurisdictionUpdate, input, {
      excludeExtraneousValues: true,
    }),
    {
      groups: [ValidationsGroupsEnum.default],
      skipMissingProperties: defaultValidationPipeOptions.skipMissingProperties,
      forbidUnknownValues: defaultValidationPipeOptions.forbidUnknownValues,
    },
  );

// What Partners' Admin > Jurisdiction configuration drawer sends
const configurationBody = (extra = {}) => ({
  id: randomUUID(),
  name: 'Bloomington',
  allowSingleUseCodeLogin: false,
  emailFromAddress: 'Bloomington <no-reply@example.com>',
  languages: [LanguagesEnum.en],
  listingApprovalPermissions: [UserRoleEnum.admin],
  duplicateListingPermissions: [UserRoleEnum.admin],
  visibleAccessibilityPriorityTypes: ['mobility'],
  visibleNeighborhoodAmenities: [NeighborhoodAmenitiesEnum.schools],
  visibleSpokenLanguages: ['english'],
  visibleApplicationAccessibilityFeatures: ['hearing'],
  visibleHouseholdMemberRelationships: ['spouse'],
  minimumListingPublishImagesRequired: 1,
  notificationsSignUpUrl: '',
  partnerTerms: 'terms',
  publicUrl: 'https://example.com',
  referralSummaryDefault: '',
  rentalAssistanceDefault: 'rental assistance',
  whatToExpect: '<p>What to expect</p>',
  whatToExpectAdditionalText: '',
  whatToExpectUnderConstruction: '',
  regions: [],
  requiredListingFields: ['name'],
  raceEthnicityConfiguration: null,
  listingFeaturesConfiguration: null,
  ...extra,
});

describe('JurisdictionUpdate', () => {
  it('accepts the jurisdiction configuration body', async () => {
    expect(await errorsOf(configurationBody())).toHaveLength(0);
  });

  it('accepts json configurations', async () => {
    expect(
      await errorsOf(
        configurationBody({
          raceEthnicityConfiguration: {
            options: [
              {
                id: 'asian',
                allowOtherText: true,
                subOptions: [{ id: 'chinese' }],
              },
            ],
          },
          listingFeaturesConfiguration: { fields: [{ id: 'wheelchairRamp' }] },
        }),
      ),
    ).toHaveLength(0);
  });

  it('rejects a malformed race and ethnicity configuration', async () => {
    expect(
      await errorsOf(
        configurationBody({
          raceEthnicityConfiguration: { options: [{ id: 5 }] },
        }),
      ),
    ).not.toHaveLength(0);
  });

  it.each(['name', 'emailFromAddress', 'allowSingleUseCodeLogin'])(
    'requires %s',
    async (field) => {
      expect(
        await errorsOf(configurationBody({ [field]: undefined })),
      ).not.toHaveLength(0);
    },
  );
});
