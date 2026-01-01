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
  Default,
  BeforeCreate,
  BeforeUpdate
} from "sequelize-typescript";
import Order from "./Order";
import Product from "./Product";

@Table({ tableName: "OrderItems" })
class OrderItem extends Model<OrderItem> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Order)
  @Column
  orderId: number;

  @BelongsTo(() => Order)
  order: Order;

  @ForeignKey(() => Product)
  @Column
  productId: number;

  @BelongsTo(() => Product)
  product: Product;

  @Column
  productName: string;

  @Column(DataType.TEXT)
  productImage: string;

  @Default(1)
  @Column
  quantity: number;

  @Default(0)
  @Column(DataType.DECIMAL(10, 2))
  unitPrice: number;

  @Default(0)
  @Column(DataType.DECIMAL(10, 2))
  totalPrice: number;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;

  @BeforeCreate
  @BeforeUpdate
  static calculateTotalPrice(instance: OrderItem) {
    if (instance.quantity && instance.unitPrice) {
      instance.totalPrice = Number(instance.quantity) * Number(instance.unitPrice);
    }
  }
}

export default OrderItem;

