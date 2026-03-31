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
  Default,
  DataType
} from "sequelize-typescript";
import Company from "./Company";

@Table({ tableName: "VotingLocations" })
class VotingLocation extends Model<VotingLocation> {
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

  @AllowNull(false)
  @Column
  zonaNumero: number;

  @AllowNull(false)
  @Column(DataType.STRING(20))
  secao: string;

  @AllowNull(false)
  @Column(DataType.STRING(255))
  localNome: string;

  @AllowNull(true)
  @Column(DataType.STRING(500))
  endereco: string;

  @AllowNull(true)
  @Column(DataType.STRING(255))
  bairro: string;

  @AllowNull(false)
  @Column(DataType.STRING(255))
  municipio: string;

  @AllowNull(false)
  @Column(DataType.CHAR(2))
  uf: string;

  @AllowNull(true)
  @Column(DataType.GEOMETRY('POINT', 4326))
  geom: any;

  @AllowNull(false)
  @Default('pending')
  @Column(DataType.STRING(10))
  geocodingStatus: string;

  @AllowNull(true)
  @Column(DataType.STRING(255))
  sourceFile: string;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default VotingLocation;
