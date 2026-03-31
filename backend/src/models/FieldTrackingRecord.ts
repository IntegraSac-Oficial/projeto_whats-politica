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
  AllowNull,
  DataType
} from "sequelize-typescript";
import Company from "./Company";
import User from "./User";

@Table({ tableName: "FieldTrackingRecords" })
class FieldTrackingRecord extends Model<FieldTrackingRecord> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => User)
  @AllowNull(false)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @AllowNull(false)
  @Column(DataType.DECIMAL(10, 8))
  latitude: number;

  @AllowNull(false)
  @Column(DataType.DECIMAL(11, 8))
  longitude: number;

  @AllowNull(false)
  @Column
  timestamp: Date;

  @AllowNull(true)
  @Column(DataType.DECIMAL(8, 2))
  accuracy: number;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default FieldTrackingRecord;
