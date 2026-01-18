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

  // Função auxiliar para converter produtos da oportunidade para o formato do OrderModal
  const convertOpportunityProducts = (products) => {
    if (!products || products.length === 0) return [];
    
    return products.map(oppProduct => ({
      id: oppProduct.productId,
      name: oppProduct.product?.name || "Produto",
      price: Number(oppProduct.unitPrice) || Number(oppProduct.product?.price) || 0,
      image: oppProduct.product?.image || null,
      quantity: oppProduct.quantity || 1
    }));
  };

  useEffect(() => {
    if (open && opportunity) {
      // PRIMEIRO: Verificar se a oportunidade já tem produtos (vem da listagem)
      // Isso evita uma busca desnecessária e melhora a UX
      if (opportunity.products && Array.isArray(opportunity.products) && opportunity.products.length > 0) {
        console.log("Usando produtos já existentes na oportunidade:", opportunity.products);
        const convertedProducts = convertOpportunityProducts(opportunity.products);
        setOpportunityProducts(convertedProducts);
        // Se já temos produtos completos (com produto.name), não precisa buscar
        const hasCompleteData = opportunity.products.some(op => op.product?.name);
        if (!hasCompleteData) {
          // Se os produtos não têm dados completos, buscar para garantir
          fetchOpportunityProducts();
        }
      } else {
        // Se não há produtos na oportunidade, buscar para ter certeza
        fetchOpportunityProducts();
      }
    } else {
      setOpportunityProducts([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, opportunity]);

  const fetchOpportunityProducts = async () => {
    if (!opportunity?.id) return;

    try {
      setLoading(true);
      // Buscar dados completos da oportunidade com produtos
      const { data } = await api.get(`/opportunities/${opportunity.id}`);
      
      console.log("Dados da oportunidade recebidos da API:", data);
      console.log("Produtos da oportunidade:", data.products);
      
      if (data.products && data.products.length > 0) {
        // Converter produtos da oportunidade para o formato do OrderModal
        const products = convertOpportunityProducts(data.products);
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

