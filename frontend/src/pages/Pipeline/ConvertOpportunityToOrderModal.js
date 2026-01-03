import React, { useState, useEffect } from "react";
import { useToast } from "../../hooks/useToast";
import api from "../../services/api";
import OrderModal from "../../components/OrderModal";

const ConvertOpportunityToOrderModal = ({ 
  open, 
  onClose, 
  opportunity, 
  onConfirm 
}) => {
  const toast = useToast();
  const [opportunityProducts, setOpportunityProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && opportunity) {
      fetchOpportunityProducts();
    } else {
      setOpportunityProducts([]);
    }
  }, [open, opportunity]);

  const fetchOpportunityProducts = async () => {
    if (!opportunity?.id) return;

    try {
      setLoading(true);
      // Buscar dados completos da oportunidade com produtos
      const { data } = await api.get(`/opportunities/${opportunity.id}`);
      
      console.log("Dados da oportunidade recebidos:", data);
      console.log("Produtos da oportunidade:", data.products);
      
      if (data.products && data.products.length > 0) {
        // Converter produtos da oportunidade para o formato do OrderModal
        const products = data.products.map(oppProduct => ({
          id: oppProduct.productId,
          name: oppProduct.product?.name || "Produto",
          price: Number(oppProduct.unitPrice) || Number(oppProduct.product?.price) || 0,
          image: oppProduct.product?.image || null,
          quantity: oppProduct.quantity || 1
        }));
        console.log("Produtos convertidos para OrderModal:", products);
        setOpportunityProducts(products);
      } else {
        // Se não há produtos, deixar vazio para o usuário adicionar manualmente
        console.log("Nenhum produto encontrado na oportunidade");
        setOpportunityProducts([]);
      }
    } catch (err) {
      console.error("Erro ao buscar produtos da oportunidade:", err);
      toast.error("Erro ao carregar produtos da oportunidade");
    } finally {
      setLoading(false);
    }
  };

  // Handler que intercepta o submit do OrderModal e chama onConfirm
  const handleOrderSubmit = async (orderData) => {
    // Chamar onConfirm com os dados do pedido
    await onConfirm(orderData);
  };

  if (!opportunity) return null;

  return (
    <OrderModal
      open={open}
      onClose={onClose}
      ticketId={opportunity.ticketId}
      contactId={opportunity.contactId}
      initialProducts={opportunityProducts}
      onCustomSubmit={handleOrderSubmit}
      title="Converter Oportunidade em Pedido"
    />
  );
};

export default ConvertOpportunityToOrderModal;

