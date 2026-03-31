declare namespace Express {
  export interface Request {
    user: { id: string; profile: string; companyId: number };
    geoScope?: import("../services/GeoScopeService/GeoScopeService").GeoScope;
  }
}
