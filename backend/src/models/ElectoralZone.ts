import {
  Table,
  Column,
  CreatedAt,
  UpdatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  ForeignKey,
  BelongsTo,
  HasMany,
  AllowNull,
  Default,
  DataType
} from "sequelize-typescript";
import Company from "./Company";
import ElectoralResult from "./ElectoralResult";

@Table({ tableName: "ElectoralZones" })
class ElectoralZone extends Model<ElectoralZone> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false)
  @Column
  zoneName: string;

  @AllowNull(true)
  @Column
  zoneNumber: number;

  @AllowNull(false)
  @Column(DataType.JSONB)
  polygon: object;

  @AllowNull(true)
  @Default(0)
  @Column
  sectionCount: number;

  @HasMany(() => ElectoralResult)
  results: ElectoralResult[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default ElectoralZone;
