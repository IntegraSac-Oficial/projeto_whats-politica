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
  AllowNull,
  Default
} from "sequelize-typescript";
import Opportunity from "./Opportunity";
import Product from "./Product";

@Table({ tableName: "OpportunityProducts" })
class OpportunityProduct extends Model<OpportunityProduct> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Opportunity)
  @AllowNull(false)
  @Column
  opportunityId: number;

  @BelongsTo(() => Opportunity)
  opportunity: Opportunity;

  @ForeignKey(() => Product)
  @Column
  productId: number;

  @BelongsTo(() => Product)
  product: Product;

  @Default(1)
  @Column
  quantity: number;

  @Default(0)
  @Column(DataType.DECIMAL(10, 2))
  unitPrice: number;

  @Column(DataType.DATE)
  sentAt: Date;

  @Column(DataType.DATE)
  viewedAt: Date;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default OpportunityProduct;

