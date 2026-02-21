import { isObject } from 'lodash-es';
import SocketWorker from './SocketWorker';

// ==============================|| SOCKET CONNECTION ||============================== //

export function socketConnection(params) {
  let userId = '';
  let companyId = '';
  
  if (isObject(params)) {
    companyId = params?.user?.companyId;
    userId = params?.user?.id;
  }

  return SocketWorker(companyId, userId);
}

export default socketConnection;
