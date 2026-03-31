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
  AllowNull,
  Unique
} from "sequelize-typescript";
import Company from "./Company";
import PipelineStage from "./PipelineStage";
import Opportunity from "./Opportunity";

@Table({ tableName: "Pipelines" })
class Pipeline extends Model<Pipeline> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  name: string;

  @Column
  description: string;

  @Default("#3F51B5")
  @Column
  color: string;

  @Column
  icon: string;

  @Default("custom")
  @Column
  type: string; // 'sales', 'orders', 'support', 'custom', 'political'

  @Default(false)
  @Column
  isDefault: boolean;

  @Default(true)
  @Column
  status: boolean;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @HasMany(() => PipelineStage, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  stages: PipelineStage[];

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

export default Pipeline;

