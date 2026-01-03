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
  Default,
  AllowNull
} from "sequelize-typescript";
import Pipeline from "./Pipeline";
import Company from "./Company";
import Opportunity from "./Opportunity";

@Table({ tableName: "PipelineStages" })
class PipelineStage extends Model<PipelineStage> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  name: string;

  @Column
  description: string;

  @Default("#64B5F6")
  @Column
  color: string;

  @Default(0)
  @Column
  order: number;

  @Default(true)
  @Column
  status: boolean;

  @Default(false)
  @Column
  isClosed: boolean;

  @Default(false)
  @Column
  isLost: boolean;

  @Default(false)
  @Column
  isWon: boolean;

  @Default(false)
  @Column
  isDefaultForNewOrders: boolean;

  @Column
  autoMoveOnOrderStatus: string;

  @ForeignKey(() => Pipeline)
  @Column
  pipelineId: number;

  @BelongsTo(() => Pipeline)
  pipeline: Pipeline;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @HasMany(() => Opportunity, {
    onUpdate: "CASCADE",
    onDelete: "RESTRICT",
    hooks: true
  })
  opportunities: Opportunity[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default PipelineStage;

