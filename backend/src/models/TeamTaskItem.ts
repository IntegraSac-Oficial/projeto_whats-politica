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
import TeamTask from "./TeamTask";

@Table({ tableName: "TeamTaskItems" })
class TeamTaskItem extends Model<TeamTaskItem> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => TeamTask)
  @AllowNull(false)
  @Column
  teamTaskId: number;

  @BelongsTo(() => TeamTask, { onDelete: "CASCADE" })
  teamTask: TeamTask;

  @AllowNull(false)
  @Column(DataType.STRING(255))
  text: string;

  @AllowNull(false)
  @Default(false)
  @Column
  completed: boolean;

  @AllowNull(false)
  @Default(0)
  @Column
  position: number;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default TeamTaskItem;
