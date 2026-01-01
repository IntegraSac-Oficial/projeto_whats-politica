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
  Default
} from "sequelize-typescript";
import Company from "./Company";
import ProductCategory from "./ProductCategory";
import OrderItem from "./OrderItem";

@Table({ tableName: "Products" })
class Product extends Model<Product> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @Column
  name: string;

  @Column(DataType.TEXT)
  description: string;

  @Column(DataType.TEXT)
  image: string;

  @Column(DataType.JSONB)
  images: string[];

  @Default(0)
  @Column(DataType.DECIMAL(10, 2))
  price: number;

  @Column(DataType.DECIMAL(10, 2))
  originalPrice: number;

  @Default(true)
  @Column
  isAvailable: boolean;

  @Default(false)
  @Column
  isHighlighted: boolean;

  @Default(false)
  @Column
  isPromotion: boolean;

  @Default("physical")
  @Column
  type: string; // 'physical' ou 'service'

  @Column(DataType.JSONB)
  customFields: object;

  @ForeignKey(() => ProductCategory)
  @Column
  categoryId: number;

  @BelongsTo(() => ProductCategory)
  category: ProductCategory;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @HasMany(() => OrderItem, {
    onUpdate: "CASCADE",
    onDelete: "SET NULL",
    hooks: true
  })
  orderItems: OrderItem[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;

  // Método auxiliar para verificar se está em promoção
  isOnPromotion(): boolean {
    return this.isPromotion && this.originalPrice > this.price;
  }
}

export default Product;

