import { ICompany } from './Company';
import { IUser } from './User';

export interface IFlowbuilder {
  id: number;
  user_id: number;
  name: string;
  company_id: number;
  active: boolean;
  flow: Record<string, string>;
  variables: Record<string, string>;
  createdAt: string;
  updatedAt: string;
  user?: IUser;
  company?: ICompany;
}