import {
  IsString,
  IsBoolean,
  ValidateNested,
  IsArray,
  IsOptional,
} from 'class-validator';
import { Type, Expose } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ValidationsGroupsEnum } from '../../enums/shared/validation-groups-enum';

export class RaceEthnicitySubOption {
  @Expose()
  @ApiProperty({
    example: 'chinese',
  })
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  id: string;

  @Expose()
  @ApiPropertyOptional({
    example: true,
  })
  @IsBoolean({ groups: [ValidationsGroupsEnum.default] })
  @IsOptional({ groups: [ValidationsGroupsEnum.default] })
  allowOtherText?: boolean;
}

export class RaceEthnicityOption {
  @Expose()
  @ApiProperty({
    example: 'asian',
  })
  @IsString({ groups: [ValidationsGroupsEnum.default] })
  id: string;

  @Expose()
  @ApiPropertyOptional({
    type: RaceEthnicitySubOption,
    isArray: true,
    description: 'The list of suboptions if this option has them',
  })
  @ValidateNested({ each: true, groups: [ValidationsGroupsEnum.default] })
  @Type(() => RaceEthnicitySubOption)
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  @IsOptional({ groups: [ValidationsGroupsEnum.default] })
  subOptions?: RaceEthnicitySubOption[];

  @Expose()
  @ApiPropertyOptional({
    example: true,
    description: 'Whether this option allows free text input',
  })
  @IsBoolean({ groups: [ValidationsGroupsEnum.default] })
  @IsOptional({ groups: [ValidationsGroupsEnum.default] })
  allowOtherText?: boolean;
}

export class RaceEthnicityConfiguration {
  @Expose()
  @ApiProperty({
    type: RaceEthnicityOption,
    isArray: true,
    description:
      'List of race/ethnicity options available for this jurisdiction',
  })
  @ValidateNested({ each: true, groups: [ValidationsGroupsEnum.default] })
  @Type(() => RaceEthnicityOption)
  @IsArray({ groups: [ValidationsGroupsEnum.default] })
  options: RaceEthnicityOption[];
}
