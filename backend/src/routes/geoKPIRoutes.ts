import express from "express";
import multer from "multer";
import isAuth from "../middleware/isAuth";
import geoScope from "../middleware/geoScope";

import * as GeoKPIController from "../controllers/GeoKPIController";
import * as AreaOfOperationController from "../controllers/AreaOfOperationController";
import * as VotingLocationController from "../controllers/VotingLocationController";

const votingLocationUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const os = require("os");
      cb(null, os.tmpdir());
    }
  }),
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB
});

const geoKPIRoutes = express.Router();

geoKPIRoutes.post(
  "/geo-kpis/geocode-all",
  isAuth,
  GeoKPIController.geocodeAllContacts
);

geoKPIRoutes.get(
  "/geo-kpis/area-of-operation",
  isAuth,
  AreaOfOperationController.show
);

geoKPIRoutes.put(
  "/geo-kpis/area-of-operation",
  isAuth,
  AreaOfOperationController.update
);

geoKPIRoutes.get(
  "/geo-kpis/by-neighborhood",
  isAuth,
  geoScope,
  GeoKPIController.byNeighborhood
);

geoKPIRoutes.get(
  "/geo-kpis/map-contacts",
  isAuth,
  geoScope,
  GeoKPIController.mapContacts
);

geoKPIRoutes.get(
  "/geo-kpis/filter-options",
  isAuth,
  geoScope,
  GeoKPIController.filterOptions
);

geoKPIRoutes.get(
  "/geo-kpis/zone-goals",
  isAuth,
  geoScope,
  GeoKPIController.zoneGoals
);

geoKPIRoutes.post(
  "/geo-kpis/electoral-zones",
  isAuth,
  GeoKPIController.createElectoralZone
);

geoKPIRoutes.get(
  "/geo-kpis/electoral-zones",
  isAuth,
  GeoKPIController.listElectoralZones
);

geoKPIRoutes.put(
  "/geo-kpis/electoral-zones/:id",
  isAuth,
  GeoKPIController.updateElectoralZone
);

geoKPIRoutes.delete(
  "/geo-kpis/electoral-zones/:id",
  isAuth,
  GeoKPIController.deleteElectoralZone
);

geoKPIRoutes.post(
  "/geo-kpis/electoral-results/import",
  isAuth,
  GeoKPIController.importElectoralResults
);

geoKPIRoutes.get(
  "/geo-kpis/electoral-results",
  isAuth,
  GeoKPIController.listElectoralResults
);

geoKPIRoutes.delete(
  "/geo-kpis/electoral-results/:id",
  isAuth,
  GeoKPIController.deleteElectoralResult
);

geoKPIRoutes.get(
  "/geo-kpis/socioeconomic-data",
  isAuth,
  geoScope,
  GeoKPIController.socioeconomicData
);

geoKPIRoutes.get(
  "/geo-kpis/infrastructure-deficit",
  isAuth,
  geoScope,
  GeoKPIController.infrastructureDeficit
);

geoKPIRoutes.get(
  "/geo-kpis/electoral-simulation",
  isAuth,
  geoScope,
  GeoKPIController.electoralSimulation
);

geoKPIRoutes.post(
  "/geo-kpis/field-tracking",
  isAuth,
  geoScope,
  GeoKPIController.createFieldTracking
);

geoKPIRoutes.get(
  "/geo-kpis/field-tracking",
  isAuth,
  geoScope,
  GeoKPIController.listFieldTracking
);

geoKPIRoutes.get(
  "/geo-kpis/contacts-timeline",
  isAuth,
  geoScope,
  GeoKPIController.contactsTimeline
);

geoKPIRoutes.get(
  "/geo-kpis/electoral-comparison",
  isAuth,
  geoScope,
  GeoKPIController.electoralComparison
);

geoKPIRoutes.get(
  "/geo-kpis/sentiment-by-region",
  isAuth,
  geoScope,
  GeoKPIController.sentimentByRegion
);

geoKPIRoutes.get(
  "/geo-kpis/forgotten-zones",
  isAuth,
  geoScope,
  GeoKPIController.forgottenZones
);

// Voting Location routes
geoKPIRoutes.post(
  "/geo-kpis/voting-locations/import",
  isAuth,
  votingLocationUpload.single("file"),
  VotingLocationController.importCSV
);

geoKPIRoutes.post(
  "/geo-kpis/voting-locations/geocode",
  isAuth,
  VotingLocationController.triggerGeocode
);

geoKPIRoutes.get(
  "/geo-kpis/voting-locations/geojson",
  isAuth,
  geoScope,
  VotingLocationController.geojson
);

geoKPIRoutes.get(
  "/geo-kpis/voting-locations/mvt/:z/:x/:y.pbf",
  isAuth,
  VotingLocationController.mvt
);

geoKPIRoutes.post(
  "/geo-kpis/voting-locations/fetch-tse",
  isAuth,
  VotingLocationController.fetchFromTSE
);

geoKPIRoutes.get(
  "/geo-kpis/voting-locations/available-years",
  isAuth,
  VotingLocationController.availableYears
);

geoKPIRoutes.get(
  "/geo-kpis/voting-locations/stats",
  isAuth,
  VotingLocationController.stats
);

geoKPIRoutes.get(
  "/geo-kpis/voting-locations",
  isAuth,
  VotingLocationController.list
);

export default geoKPIRoutes;
