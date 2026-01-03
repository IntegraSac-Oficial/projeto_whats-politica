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
  DataType,
  Default,
  BeforeCreate,
  AllowNull
} from "sequelize-typescript";
import Company from "./Company";
import Contact from "./Contact";
import Ticket from "./Ticket";
import User from "./User";
import OrderItem from "./OrderItem";
import Pipeline from "./Pipeline";
import PipelineStage from "./PipelineStage";

@Table({ tableName: "Orders" })
class Order extends Model<Order> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @Column
  orderNumber: string;

  @Default("pending")
  @Column
  status: string; // 'pending', 'confirmed', 'cancelled'

  @Default(0)
  @Column(DataType.DECIMAL(10, 2))
  total: number;

  @Default(0)
  @Column(DataType.DECIMAL(10, 2))
  discount: number;

  @Column(DataType.TEXT)
  notes: string;

  @ForeignKey(() => Contact)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;

  @ForeignKey(() => Ticket)
  @Column
  ticketId: number;

  @BelongsTo(() => Ticket)
  ticket: Ticket;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => User)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @ForeignKey(() => Pipeline)
  @AllowNull(true)
  @Column
  pipelineId: number;

  @BelongsTo(() => Pipeline)
  pipeline: Pipeline;

  @ForeignKey(() => PipelineStage)
  @AllowNull(true)
  @Column
  stageId: number;

  @BelongsTo(() => PipelineStage)
  stage: PipelineStage;

  @HasMany(() => OrderItem, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  items: OrderItem[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;

  // Método auxiliar para calcular total
  calculateTotal(): number {
    if (this.items && this.items.length > 0) {
      const itemsTotal = this.items.reduce(
        (sum, item) => sum + Number(item.totalPrice || 0),
        0
      );
      return itemsTotal - Number(this.discount || 0);
    }
    return Number(this.total || 0);
  }
}

export default Order;

