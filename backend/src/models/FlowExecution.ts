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
import FlowBuilder from "./FlowBuilder";
import Ticket from "./Ticket";
import Contact from "./Contact";
import Company from "./Company";

@Table({ tableName: "FlowExecutions" })
class FlowExecution extends Model<FlowExecution> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => FlowBuilder)
  @Column
  flowBuilderId: number;

  @BelongsTo(() => FlowBuilder)
  flowBuilder: FlowBuilder;

  @ForeignKey(() => Ticket)
  @Column
  ticketId: number;

  @BelongsTo(() => Ticket)
  ticket: Ticket;

  @ForeignKey(() => Contact)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @Column
  currentNodeId: string | null;

  @Column(DataType.JSON)
  variables: Record<string, any>;

  @Default("running")
  @Column(DataType.ENUM("running", "paused", "completed", "failed", "cancelled"))
  status: "running" | "paused" | "completed" | "failed" | "cancelled";

  @Column
  lastExecutedAt: Date | null;

  @Column
  completedAt: Date | null;

  @Column(DataType.TEXT)
  errorMessage: string | null;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default FlowExecution;

