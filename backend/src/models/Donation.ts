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

@Table({ tableName: "Donations" })
class Donation extends Model<Donation> {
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
  @Default("confirmada")
  @Column(DataType.ENUM("confirmada", "promessa", "cancelada"))
  status: string;

  @AllowNull(false)
  @Column(DataType.DATEONLY)
  date: string;

  @Column
  paymentMethod: string;

  @AllowNull(false)
  @Column
  donor: string;

  @Column(DataType.TEXT)
  notes: string;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default Donation;
