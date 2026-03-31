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
  Default,
  AllowNull,
  DataType
} from "sequelize-typescript";
import Company from "./Company";

@Table({ tableName: "Expenses" })
class Expense extends Model<Expense> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false)
  @Column(DataType.DECIMAL(10, 2))
  value: number;

  @AllowNull(false)
  @Default("pendente")
  @Column(DataType.ENUM("paga", "pendente", "cancelada"))
  status: string;

  @AllowNull(false)
  @Column(DataType.DATEONLY)
  date: string;

  @Column
  category: string;

  @AllowNull(false)
  @Column
  supplier: string;

  @Column(DataType.TEXT)
  notes: string;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default Expense;
