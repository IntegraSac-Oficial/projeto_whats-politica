import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";

import ModalImage from "react-modal-image";
import { getBackendUrl } from "../../config";

const useStyles = makeStyles(theme => ({
  messageMedia: {
    objectFit: "cover",
    margin: 15,
    width: 140,
    height: 140,
    borderRadius: 10,
  },
}));

const ModalImageContatc = ({ imageUrl }) => {
  const classes = useStyles();
  const [fetching, setFetching] = useState(true);
  const [blobUrl, setBlobUrl] = useState("");
  

  useEffect(() => {
    if (!imageUrl) return;
    const fetchImage = async () => {
      try {
        const fullUrl = imageUrl.startsWith("http")
          ? imageUrl
          : `${getBackendUrl()}${imageUrl}`;

        const response = await fetch(fullUrl, { credentials: "omit" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        setBlobUrl(url);
      } catch (err) {
        console.error("Erro ao carregar imagem contato:", err);
        setBlobUrl(imageUrl);
      } finally {
        setFetching(false);
      }
    };
    fetchImage();
  }, [imageUrl]);

  return (
    <ModalImage
      className={classes.messageMedia}
      smallSrcSet={fetching ? imageUrl : blobUrl}
      medium={fetching ? imageUrl : blobUrl}
      large={fetching ? imageUrl : blobUrl}
      showRotate="true"
      alt="image"
    />
  );
};


export default ModalImageContatc;