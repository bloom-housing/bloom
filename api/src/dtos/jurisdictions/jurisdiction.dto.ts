import { Expose, Type } from 'class-transformer';
import {
  IsString,
  MaxLength,
  IsDefined,
  IsEnum,
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsUUID,
  ValidateNested,
  IsBoolean,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  LanguagesEnum,
  UserRoleEnum,
  NeighborhoodAmenitiesEnum,
} from '@prisma/client';
import { FeatureFlag } from '../feature-flags/feature-flag.dto';
import { AbstractDTO } from '../shared/abstract.dto';
import { IdDTO } from '../shared/id.dto';
import { ValidationsGroupsEnum } from '../../enums/shared/validation-groups-enum';
import { UnitAccessibilityPriorityTypeEnum } from '../../enums/units/accessibility-priority-type-enum';
import { SpokenLanguageEnum } from '../../enums/applications/spoken-language-enum';
import { ApplicationAccessibilityFeatureEnum } from '../../enums/applications/application-accessibility-feature-enum';
import { HouseholdMemberRelationship } from '../../enums/applications/household-member-relationship-enum';
import { ListingFeaturesConfiguration } from './listing-features-config.dto';
import { RaceEthnicityConfiguration } from './race-ethnicity-configuration.dto';
import { BrandDTO } from './brand.dto';

export class Jurisdiction extends AbstractDTO {
  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @MaxLength(256, { groups: [ValidationsGroupsEnum.default] })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty()
  name: string;

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional()
  notificationsSignUpUrl?: string;

  @Expose()
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  @ArrayMaxSize(256, { groups: [ValidationsGroupsEnum.default] })
  @IsEnum(LanguagesEnum, {
    groups: [ValidationsGroupsEnum.default],
    each: true,
  })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({
    enum: LanguagesEnum,
    enumName: 'LanguagesEnum',
    isArray: true,
  })
  languages: LanguagesEnum[];

  @Expose()
  @ValidateNested({ groups: [ValidationsGroupsEnum.default] })
  @Type(() => IdDTO)
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({ type: IdDTO, isArray: true })
  multiselectQuestions: IdDTO[];

  @Expose()
  @IsOptional({ groups: [ValidationsGroupsEnum.default] })
  @IsNumber({}, { groups: [ValidationsGroupsEnum.default] })
  @Min(1, { groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional()
  lotteryAutoPublishDays?: number;

  @Expose()
  @IsOptional({ groups: [ValidationsGroupsEnum.default] })
  @IsNumber({}, { groups: [ValidationsGroupsEnum.default] })
  @Min(-90, { groups: [ValidationsGroupsEnum.default] })
  @Max(90, { groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional({
    description:
      'Latitude the public listings map is centered on before it fits to listing pins',
  })
  mapCenterLatitude?: number;

  @Expose()
  @IsOptional({ groups: [ValidationsGroupsEnum.default] })
  @IsNumber({}, { groups: [ValidationsGroupsEnum.default] })
  @Min(-180, { groups: [ValidationsGroupsEnum.default] })
  @Max(180, { groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional({
    description:
      'Longitude the public listings map is centered on before it fits to listing pins',
  })
  mapCenterLongitude?: number;

  @Expose()
  @IsNumber()
  @ApiPropertyOptional()
  minimumListingPublishImagesRequired?: number;

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional()
  partnerTerms?: string;

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty()
  publicUrl: string;

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty()
  emailFromAddress: string;

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional()
  referralSummaryDefault?: string;

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty()
  rentalAssistanceDefault: string;

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty()
  whatToExpect: string;

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty()
  whatToExpectAdditionalText: string;

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty()
  whatToExpectUnderConstruction: string;

  @Expose()
  @IsBoolean({ groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional()
  enablePartnerSettings?: boolean;

  @Expose()
  @IsBoolean({ groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional()
  enablePartnerDemographics?: boolean;

  @Expose()
  @IsBoolean({ groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional()
  enableGeocodingPreferences?: boolean;

  @Expose()
  @IsBoolean({ groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional()
  enableGeocodingRadiusMethod?: boolean;

  @Expose()
  @IsBoolean({ groups: [ValidationsGroupsEnum.default] })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty()
  allowSingleUseCodeLogin: boolean;

  @Expose()
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  @IsEnum(UserRoleEnum, {
    groups: [ValidationsGroupsEnum.default],
    each: true,
  })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({
    enum: UserRoleEnum,
    enumName: 'UserRoleEnum',
    example: [UserRoleEnum.admin],
    isArray: true,
  })
  listingApprovalPermissions: UserRoleEnum[];

  @Expose()
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  @IsEnum(UserRoleEnum, {
    groups: [ValidationsGroupsEnum.default],
    each: true,
  })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({
    enum: UserRoleEnum,
    enumName: 'UserRoleEnum',
    example: [UserRoleEnum.admin],
    isArray: true,
  })
  duplicateListingPermissions: UserRoleEnum[];

  @Expose()
  @ValidateNested({ groups: [ValidationsGroupsEnum.default] })
  @Type(() => FeatureFlag)
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({ type: FeatureFlag, isArray: true })
  featureFlags: FeatureFlag[];

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default], each: true })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({ isArray: true })
  requiredListingFields: string[];

  @Expose()
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  @IsEnum(NeighborhoodAmenitiesEnum, {
    groups: [ValidationsGroupsEnum.default],
    each: true,
  })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({
    enum: NeighborhoodAmenitiesEnum,
    enumName: 'NeighborhoodAmenitiesEnum',
    isArray: true,
  })
  visibleNeighborhoodAmenities: NeighborhoodAmenitiesEnum[];

  @Expose()
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  @IsEnum(UnitAccessibilityPriorityTypeEnum, {
    groups: [ValidationsGroupsEnum.default],
    each: true,
  })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({
    enum: UnitAccessibilityPriorityTypeEnum,
    enumName: 'UnitAccessibilityPriorityTypeEnum',
    isArray: true,
  })
  visibleAccessibilityPriorityTypes: UnitAccessibilityPriorityTypeEnum[];

  @Expose()
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  @IsEnum(SpokenLanguageEnum, {
    groups: [ValidationsGroupsEnum.default],
    each: true,
  })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({
    enum: SpokenLanguageEnum,
    enumName: 'SpokenLanguageEnum',
    isArray: true,
  })
  visibleSpokenLanguages: SpokenLanguageEnum[];

  @Expose()
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  @IsEnum(ApplicationAccessibilityFeatureEnum, {
    groups: [ValidationsGroupsEnum.default],
    each: true,
  })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({
    enum: ApplicationAccessibilityFeatureEnum,
    enumName: 'ApplicationAccessibilityFeatureEnum',
    isArray: true,
  })
  visibleApplicationAccessibilityFeatures: ApplicationAccessibilityFeatureEnum[];

  @Expose()
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  @IsEnum(HouseholdMemberRelationship, {
    groups: [ValidationsGroupsEnum.default],
    each: true,
  })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({
    enum: HouseholdMemberRelationship,
    enumName: 'HouseholdMemberRelationship',
    isArray: true,
  })
  visibleHouseholdMemberRelationships: HouseholdMemberRelationship[];

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default], each: true })
  @IsDefined({ groups: [ValidationsGroupsEnum.default] })
  @ApiProperty({ isArray: true })
  regions: string[];

  @Expose()
  @IsString({ groups: [ValidationsGroupsEnum.default], each: true })
  @ApiPropertyOptional({ type: String, isArray: true })
  enabledStopLightRuleKeys?: string[];

  @Expose()
  @ValidateNested({ groups: [ValidationsGroupsEnum.default] })
  @Type(() => ListingFeaturesConfiguration)
  @ApiPropertyOptional({ type: ListingFeaturesConfiguration })
  listingFeaturesConfiguration?: ListingFeaturesConfiguration;

  @Expose()
  @ValidateNested({ groups: [ValidationsGroupsEnum.default] })
  @Type(() => RaceEthnicityConfiguration)
  @ApiPropertyOptional({ type: RaceEthnicityConfiguration })
  raceEthnicityConfiguration?: RaceEthnicityConfiguration;

  @Expose()
  @Type(() => IdDTO)
  @ApiPropertyOptional({ isArray: true, type: IdDTO })
  subJurisdictions?: IdDTO[];

  @Expose()
  @IsOptional({ groups: [ValidationsGroupsEnum.default] })
  @ValidateNested({ groups: [ValidationsGroupsEnum.default] })
  @Type(() => BrandDTO)
  @ApiPropertyOptional({ type: BrandDTO, nullable: true })
  brand?: BrandDTO | null;

  @Expose()
  @IsOptional({ groups: [ValidationsGroupsEnum.default] })
  @IsUUID(4, { groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional({ nullable: true })
  brandLogoAssetId?: string | null;

  @Expose()
  @IsOptional({ groups: [ValidationsGroupsEnum.default] })
  @IsUUID(4, { groups: [ValidationsGroupsEnum.default] })
  @ApiPropertyOptional({ nullable: true })
  brandFaviconAssetId?: string | null;
}
