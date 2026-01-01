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
  DataType
} from "sequelize-typescript";
import Opportunity from "./Opportunity";
import User from "./User";
import Company from "./Company";
import PipelineStage from "./PipelineStage";

@Table({ tableName: "OpportunityHistories" })
class OpportunityHistory extends Model<OpportunityHistory> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  action: string; // 'create', 'update', 'stage_change', 'value_change', 'status_change'

  @Column(DataType.TEXT)
  description: string;

  @Column(DataType.JSONB)
  details: any; // Details of the change (from/to values)

  @ForeignKey(() => PipelineStage)
  @Column
  fromStageId: number;

  @BelongsTo(() => PipelineStage, { foreignKey: "fromStageId" })
  fromStage: PipelineStage;

  @ForeignKey(() => PipelineStage)
  @Column
  toStageId: number;

  @BelongsTo(() => PipelineStage, { foreignKey: "toStageId" })
  toStage: PipelineStage;

  @ForeignKey(() => Opportunity)
  @Column
  opportunityId: number;

  @BelongsTo(() => Opportunity)
  opportunity: Opportunity;

  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default OpportunityHistory;

