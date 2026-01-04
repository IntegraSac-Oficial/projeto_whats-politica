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
import Product from "./Product";

@Table({ tableName: "ProductCategories" })
class ProductCategory extends Model<ProductCategory> {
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

  @Default(0)
  @Column
  order: number;

  @Default(true)
  @Column
  isActive: boolean;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => ProductCategory)
  @Column
  parentId: number;

  @BelongsTo(() => ProductCategory, "parentId")
  parent: ProductCategory;

  @HasMany(() => ProductCategory, "parentId")
  children: ProductCategory[];

  @HasMany(() => Product, {
    onUpdate: "CASCADE",
    onDelete: "SET NULL",
    hooks: true
  })
  products: Product[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default ProductCategory;

