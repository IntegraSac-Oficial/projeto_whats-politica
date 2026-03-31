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
  AllowNull
} from "sequelize-typescript";
import Company from "./Company";
import ElectoralZone from "./ElectoralZone";

@Table({ tableName: "ElectoralResults" })
class ElectoralResult extends Model<ElectoralResult> {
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

  @ForeignKey(() => ElectoralZone)
  @AllowNull(false)
  @Column
  electoralZoneId: number;

  @BelongsTo(() => ElectoralZone)
  electoralZone: ElectoralZone;

  @AllowNull(false)
  @Column
  candidateName: string;

  @AllowNull(false)
  @Column
  partyName: string;

  @AllowNull(false)
  @Column
  votes: number;

  @AllowNull(false)
  @Column
  totalVotes: number;

  @AllowNull(false)
  @Column
  year: number;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default ElectoralResult;
