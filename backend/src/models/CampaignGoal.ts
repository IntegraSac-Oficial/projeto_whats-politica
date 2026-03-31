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
  AllowNull,
  Unique,
  DataType
} from "sequelize-typescript";
import Company from "./Company";

@Table({ tableName: "CampaignGoals" })
class CampaignGoal extends Model<CampaignGoal> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @Unique
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false)
  @Column(DataType.DECIMAL(10, 2))
  goalValue: number;

  @Column(DataType.TEXT)
  description: string;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default CampaignGoal;
