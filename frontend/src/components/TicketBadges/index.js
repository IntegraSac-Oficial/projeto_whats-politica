import React, { useState, useEffect, useContext } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Chip, Box, Tooltip } from "@material-ui/core";
import { TrendingUp, ShoppingCart } from "lucide-react";
import api from "../../services/api";
import { useHistory } from "react-router-dom";
import { AuthContext } from "../../context/Auth/AuthContext";

const useStyles = makeStyles((theme) => ({
  badgesContainer: {
    display: "flex",
    gap: theme.spacing(0.5),
    marginTop: theme.spacing(0.5),
    flexWrap: "wrap",
  },
  badge: {
    fontSize: "0.7rem",
    height: 20,
    cursor: "pointer",
    "&:hover": {
      transform: "scale(1.05)",
    },
  },
}));

const TicketBadges = ({ ticket }) => {
  const classes = useStyles();
  const history = useHistory();
  const { user } = useContext(AuthContext);
  const [data, setData] = useState({ opportunity: null, order: null, loading: true });

  useEffect(() => {
    const ticketId = ticket?.id;
    
    if (!ticketId) {
      setData({ opportunity: null, order: null, loading: false });
      return;
    }

    let isCurrent = true;
    setData(prev => ({ ...prev, loading: true }));

    const fetchData = async () => {
      try {
        const [oppRes, orderRes] = await Promise.all([
          api.get("/opportunities", { params: { ticketId, status: "all" } }),
          api.get("/orders", { params: { ticketId } })
        ]);

        if (!isCurrent) return;

        const opp = oppRes.data?.records?.[0] || null;
        const ord = orderRes.data?.records?.[0] || null;

        setData({ opportunity: opp, order: ord, loading: false });
      } catch (err) {
        if (isCurrent) {
          setData({ opportunity: null, order: null, loading: false });
        }
      }
    };

    fetchData();

    return () => {
      isCurrent = false;
    };
  }, [ticket?.id]);

  const { opportunity, order, loading } = data;

  if (loading) {
    return null;
  }

  const showOpp = opportunity && !opportunity.orderId;
  const showOrder = order && order.status !== "cancelled" && order.status !== "canceled";

  if (!showOpp && !showOrder) {
    return null;
  }

  const handleOpportunityClick = () => {
    if (opportunity?.pipelineId) {
      history.push(`/pipeline?pipelineId=${opportunity.pipelineId}`);
    }
  };

  const handleOrderClick = () => {
    history.push(`/orders`);
  };

  return (
    <Box className={classes.badgesContainer}>
      {showOpp && (
        <Tooltip title={`Oportunidade: ${opportunity.title || "Sem título"}`}>
          <Chip
            icon={<TrendingUp size={12} />}
            label="Oportunidade"
            size="small"
            className={classes.badge}
            onClick={handleOpportunityClick}
            style={{
              backgroundColor: opportunity.pipeline?.color || "#9C27B0",
              color: "white",
            }}
          />
        </Tooltip>
      )}
      {showOrder && (
        <Tooltip title={`Pedido: ${order.orderNumber}`}>
          <Chip
            icon={<ShoppingCart size={12} />}
            label={`Pedido ${order.orderNumber}`}
            size="small"
            className={classes.badge}
            onClick={handleOrderClick}
            style={{
              backgroundColor: "#4CAF50",
              color: "white",
            }}
          />
        </Tooltip>
      )}
    </Box>
  );
};

export default TicketBadges;
