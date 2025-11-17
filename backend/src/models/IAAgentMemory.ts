import {
  Table,
  Column,
  CreatedAt,
  UpdatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  DataType,
  AllowNull
} from "sequelize-typescript";

@Table
class IAAgentMemory extends Model<IAAgentMemory> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Column
  conversationId: string;

  @AllowNull(false)
  @Column
  nodeId: string;

  @AllowNull(false)
  @Column
  flowId: number;

  @AllowNull(false)
  @Column(DataType.TEXT)
  role: string; // 'system', 'user', ou 'assistant'

  @AllowNull(false)
  @Column(DataType.TEXT)
  content: string;

  @AllowNull(false)
  @Column
  companyId: number;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default IAAgentMemory;

