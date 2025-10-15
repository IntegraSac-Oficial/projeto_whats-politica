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
  DataType,
  Default
} from "sequelize-typescript";
import User from "./User";
import Company from "./Company";

@Table({ tableName: "FlowBuilders" })
class FlowBuilder extends Model<FlowBuilder> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @Column
  name: string;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @Default(false)
  @Column
  active: boolean;

  @Column(DataType.JSON)
  flow: object | null;

  @Column(DataType.JSON)
  variables: object | null;

  @Column
  triggerType: string; // all, keyword, queue, tag, schedule

  @Column(DataType.TEXT)
  triggerKeywords: string; // JSON array of keywords

  @Column(DataType.TEXT)
  triggerQueues: string; // JSON array of queue IDs

  @Column(DataType.TEXT)
  triggerTags: string; // JSON array of tag IDs

  @Column(DataType.TEXT)
  triggerSchedule: string; // JSON with schedule configuration

  @Default(0)
  @Column
  priority: number; // Higher = more priority

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default FlowBuilder;

