import {
  Table,
  Column,
  CreatedAt,
  UpdatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  DataType
} from "sequelize-typescript";

@Table({
  tableName: "Helps"
})
class Help extends Model<Help> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @Column
  title: string;

  @Column
  description: string;

  @Column
  video: string;

  @Column
  link: string;

  @Column
  tags: string;

  @Column
  helpType: 'general' | 'contextual';

  @Column
  pageKey: string;

  @Column
  imageUrl: string;

  @Column
  textContent: string;

  @Column(DataType.JSON)
  textItems: Array<{
    id: string;
    title: string;
    content: string;
  }>;

  @Column(DataType.JSON)
  imageItems: Array<{
    id: string;
    title: string;
    url: string;
    description?: string;
  }>;

  @Column(DataType.JSON)
  videoItems: Array<{
    id: string;
    title: string;
    videoId: string;
    description?: string;
  }>;

  @Column(DataType.JSON)
  contentBlocks: Array<{
    id: string;
    type: 'text' | 'image' | 'video';
    order: number;
    data: {
      title: string;
      content?: string;
      url?: string;
      videoId?: string;
      description?: string;
    };
  }>;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default Help;
