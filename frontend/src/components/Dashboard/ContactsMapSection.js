import React, { useState, useEffect, useCallback, useContext, useMemo } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Typography, Box, CircularProgress } from "@material-ui/core";
import RoomIcon from "@material-ui/icons/Room";

import api from "../../services/api";
import { AuthContext } from "../../context/Auth/AuthContext";
import ContactsMap from "./ContactsMap";
import MapFilters from "./MapFilters";
import GeoKPICards from "./GeoKPICards";

const useStyles = makeStyles((theme) => ({
  sectionTitle: {
    fontSize: "1.1rem",
    fontWeight: 600,
    color: theme.palette.primary.main,
    marginBottom: theme.spacing(2),
    paddingBottom: theme.spacing(1),
    borderBottom: `1px solid ${theme.palette.divider}`,
    display: "flex",
    alignItems: "center",
  },
  loadingContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: 300,
  },
}));

const ContactsMapSection = () => {
  const classes = useStyles();
  const { user } = useContext(AuthContext);

  const [contacts, setContacts] = useState([]);
  const [neighborhoodData, setNeighborhoodData] = useState([]);
  const [totalContacts, setTotalContacts] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [selectedNeighborhood, setSelectedNeighborhood] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [selectedStageId, setSelectedStageId] = useState("");

  // Derived lists for filter dropdowns
  const [allTags, setAllTags] = useState([]);
  const [allStages, setAllStages] = useState([]);

  const fetchMapContacts = useCallback(async () => {
    try {
      const params = {};
      if (selectedNeighborhood) params.neighborhood = selectedNeighborhood;
      if (selectedTagIds.length > 0)
        params.tagIds = JSON.stringify(selectedTagIds);
      if (selectedStageId) params.pipelineStageId = selectedStageId;
      params.limit = 1000;

      const { data } = await api.get("/geo-kpis/map-contacts", { params });
      setContacts(data.contacts || []);
      setTotalContacts(data.total || 0);

      // Extract unique tags and stages from contacts for filter dropdowns
      const tagsMap = {};
      const stagesMap = {};
      (data.contacts || []).forEach((c) => {
        (c.tags || []).forEach((t) => {
          tagsMap[t.id] = t;
        });
        if (c.pipelineStage) {
          stagesMap[c.pipelineStage.id] = c.pipelineStage;
        }
      });
      setAllTags((prev) => {
        const merged = { ...Object.fromEntries(prev.map((t) => [t.id, t])) };
        Object.assign(merged, tagsMap);
        return Object.values(merged);
      });
      setAllStages((prev) => {
        const merged = { ...Object.fromEntries(prev.map((s) => [s.id, s])) };
        Object.assign(merged, stagesMap);
        return Object.values(merged);
      });
    } catch (err) {
      console.error("Error fetching map contacts:", err);
    }
  }, [selectedNeighborhood, selectedTagIds, selectedStageId]);

  const fetchNeighborhoodData = useCallback(async () => {
    try {
      const params = {};
      if (selectedNeighborhood) params.neighborhood = selectedNeighborhood;
      if (selectedTagIds.length > 0)
        params.tagIds = JSON.stringify(selectedTagIds);
      if (selectedStageId) params.pipelineStageId = selectedStageId;

      const { data } = await api.get("/geo-kpis/by-neighborhood", { params });
      setNeighborhoodData(data || []);
    } catch (err) {
      console.error("Error fetching neighborhood data:", err);
    }
  }, [selectedNeighborhood, selectedTagIds, selectedStageId]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchMapContacts(), fetchNeighborhoodData()]);
    setLoading(false);
  }, [fetchMapContacts, fetchNeighborhoodData]);

  // Initial load and filter changes
  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Neighborhood list for filter dropdown (from all neighborhood data, unfiltered)
  const [allNeighborhoods, setAllNeighborhoods] = useState([]);
  useEffect(() => {
    const fetchAllNeighborhoods = async () => {
      try {
        const { data } = await api.get("/geo-kpis/by-neighborhood");
        setAllNeighborhoods(data.map((d) => d.neighborhood).filter(Boolean));
      } catch (err) {
        console.error("Error fetching all neighborhoods:", err);
      }
    };
    fetchAllNeighborhoods();
  }, []);

  // Also fetch all tags and stages on mount (unfiltered)
  useEffect(() => {
    const fetchUnfilteredContacts = async () => {
      try {
        const { data } = await api.get("/geo-kpis/map-contacts", {
          params: { limit: 1000 },
        });
        const tagsMap = {};
        const stagesMap = {};
        (data.contacts || []).forEach((c) => {
          (c.tags || []).forEach((t) => {
            tagsMap[t.id] = t;
          });
          if (c.pipelineStage) {
            stagesMap[c.pipelineStage.id] = c.pipelineStage;
          }
        });
        setAllTags(Object.values(tagsMap));
        setAllStages(Object.values(stagesMap));
      } catch (err) {
        // Silently fail — filters will just be empty
      }
    };
    fetchUnfilteredContacts();
  }, []);

  const totalWithCoords = useMemo(() => {
    // When no filters, totalContacts from API is the count with coords
    // When filters applied, contacts.length is the filtered count
    return totalContacts;
  }, [totalContacts]);

  if (loading && contacts.length === 0) {
    return (
      <>
        <Typography component="div" className={classes.sectionTitle}>
          <RoomIcon style={{ marginRight: 8 }} fontSize="small" />
          Mapa de Contatos
        </Typography>
        <Box className={classes.loadingContainer}>
          <CircularProgress />
        </Box>
      </>
    );
  }

  return (
    <>
      <Typography component="div" className={classes.sectionTitle}>
        <RoomIcon style={{ marginRight: 8 }} fontSize="small" />
        Mapa de Contatos
      </Typography>

      <GeoKPICards
        neighborhoodData={neighborhoodData}
        totalContacts={totalContacts}
        totalWithCoords={totalWithCoords}
      />

      <Box mt={2}>
        <MapFilters
          neighborhoods={allNeighborhoods}
          tags={allTags}
          pipelineStages={allStages}
          selectedNeighborhood={selectedNeighborhood}
          setSelectedNeighborhood={setSelectedNeighborhood}
          selectedTagIds={selectedTagIds}
          setSelectedTagIds={setSelectedTagIds}
          selectedStageId={selectedStageId}
          setSelectedStageId={setSelectedStageId}
        />
      </Box>

      <ContactsMap contacts={contacts} />
    </>
  );
};

export default React.memo(ContactsMapSection);
