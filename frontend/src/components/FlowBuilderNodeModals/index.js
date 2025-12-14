import React, { Fragment } from 'react';
import FlowBuilderAddHttpModal from '../FlowBuilderAddHttpModal';
import FlowBuilderAddIfNodeModal from '../FlowBuilderAddIfNodeModal';
import FlowBuilderAddInputNodeModal from '../FlowBuilderAddInputNodeModal';
import FlowBuilderAddLaneModal from '../FlowBuilderAddLaneModal';
import FlowBuilderAddSqlModal from '../FlowBuilderAddSqlModal';
import FlowBuilderAddTagModal from '../FlowBuilderAddTagModal';
import FlowBuilderTicketModal from '../FlowBuilderAddTicketModal';
import FlowBuilderCallFlowModal from '../FlowBuilderCallFlowModal';
import FlowBuilderIntervalModal from '../FlowBuilderIntervalModal';
import FlowBuilderAddMessageBufferModal from '../FlowBuilderAddMessageBufferModal';
import FlowBuilderMenuModal from '../FlowBuilderMenuModal';
import FlowBuilderDynamicMenuModal from '../FlowBuilderDynamicMenuModal';
import FlowBuilderRandomizerModal from '../FlowBuilderRandomizerModal';
import FlowBuilderSetVariableNodeModal from '../FlowBuilderSetVariableNodeModal';
import FlowBuilderSingleBlockModal from '../FlowBuilderSingleBlockModal';
import FlowBuilderAddCarteiraModal from '../FlowBuilderAddCarteiraModal';
import FlowBuilderAddScheduleModal from '../FlowBuilderAddScheduleModal';
import FlowBuilderAddEndModal from '../FlowBuilderAddEndModal';
// import FlowBuilderStartNodeModal from '../FlowBuilderStartNodeModal';
// import FlowBuilderActiveMessageModal from '../FlowBuilderActiveMessageModal';
// import FlowBuilderAddMcpClientModal from '../FlowBuilderAddMcpClientModal';
import FlowBuilderAddIAAgentModal from '../FlowBuilderAddIAAgentModal';
import FlowBuilderAddClassifierModal from '../FlowBuilderAddClassifierModal';
import FlowBuilderAddAsaasModal from '../FlowBuilderAddAsaasModal';
import FlowBuilderAddAgendamentoModal from '../FlowBuilderAddAgendamentoModal';
import FlowBuilderAddGrupoModal from '../FlowBuilderAddGrupoModal';

export default function FlowBuilderNodeModals({
  currentModal,
  setCurrentModal,
  openType,
  modalAdd,
  dataNode,
  setOpenType,
  updateNode,
  variables,
  setVariables,
  currentFlowId, // ID do fluxo atual para validação de loops
}) {
  console.log('currentModal', currentModal);
  console.log('openType', openType);

  const onClose = (type) => {
    setOpenType(type);
    setCurrentModal(null);
  };

  if (!dataNode) {
    return <Fragment />;
  }

  const renderModal = () => {
    switch (currentModal) {
      // case 'start':
      //   return (
      //     <FlowBuilderStartNodeModal
      //       open={openType}
      //       onSave={modalAdd.start}
      //       data={dataNode}
      //       onUpdate={updateNode}
      //       close={onClose}
      //     />
      //   );
      case 'singleBlock':
        return (
          <FlowBuilderSingleBlockModal
            open={openType}
            onSave={modalAdd.singleBlock}
            data={dataNode}
            onUpdate={updateNode}
            onClose={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      // case 'activeMessage':
      //   return (
      //     <FlowBuilderActiveMessageModal
      //       open={openType}
      //       onSave={modalAdd.activeMessage}
      //       data={dataNode}
      //       onUpdate={updateNode}
      //       close={onClose}
      //       variables={variables}
      //       setVariables={setVariables}
      //     />
      //   );
      case 'menu':
        return (
          <FlowBuilderMenuModal
            open={openType}
            onSave={modalAdd.menu}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'dynamicMenu':
        return (
          <FlowBuilderDynamicMenuModal
            open={openType}
            onSave={modalAdd.dynamicMenu}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'interval':
        return (
          <FlowBuilderIntervalModal
            open={openType}
            onSave={modalAdd.interval}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'messageBuffer':
        return (
          <FlowBuilderAddMessageBufferModal
            open={openType}
            onSave={modalAdd.messageBuffer}
            onUpdate={updateNode}
            close={onClose}
            data={dataNode}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'randomizer':
        return (
          <FlowBuilderRandomizerModal
            open={openType}
            onSave={modalAdd.randomizer}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'ticket':
        return (
          <FlowBuilderTicketModal
            open={openType}
            onSave={modalAdd.ticket}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'sql':
        return (
          <FlowBuilderAddSqlModal
            open={openType}
            onSave={modalAdd.sql}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'http':
        return (
          <FlowBuilderAddHttpModal
            open={openType}
            onSave={modalAdd.http}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      // case 'mcpClient':
      //   return (
      //     <FlowBuilderAddMcpClientModal
      //       open={openType}
      //       onSave={modalAdd.mcpClient}
      //       data={dataNode}
      //       onUpdate={updateNode}
      //       close={onClose}
      //       variables={variables}
      //       setVariables={setVariables}
      //     />
      //   );
      case 'iaAgent':
        return (
          <FlowBuilderAddIAAgentModal
            open={openType}
            onSave={modalAdd.iaAgent}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'flow':
      case 'callFlow':
        return (
          <FlowBuilderCallFlowModal
            open={openType}
            onSave={modalAdd.flow || modalAdd.callFlow}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
            currentFlowId={currentFlowId}
          />
        );
      case 'if':
        return (
          <FlowBuilderAddIfNodeModal
            open={openType}
            onSave={modalAdd.if}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'input':
        return (
          <FlowBuilderAddInputNodeModal
            open={openType === 'edit' || openType === 'create'}
            onClose={() => onClose(null)}
            onSave={modalAdd.input}
            initialData={dataNode?.data}
            existingVariables={variables}
          />
        );
      case 'setVariable':
        return (
          <FlowBuilderSetVariableNodeModal
            open={openType}
            onSave={modalAdd.setVariable}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'tag':
        return (
          <FlowBuilderAddTagModal
            isOpen={openType}
            onSave={modalAdd.tag}
            data={dataNode}
            onUpdate={updateNode}
            onClose={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'lane':
        return (
          <FlowBuilderAddLaneModal
            open={openType}
            onSave={modalAdd.lane}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'carteira':
        return (
          <FlowBuilderAddCarteiraModal
            open={openType}
            onSave={modalAdd.carteira}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
          />
        );
      case 'schedule':
        return (
          <FlowBuilderAddScheduleModal
            open={openType}
            onSave={modalAdd.schedule}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'classifier':
        return (
          <FlowBuilderAddClassifierModal
            open={openType}
            onSave={modalAdd.classifier}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'asaas':
        return (
          <FlowBuilderAddAsaasModal
            open={openType}
            onSave={modalAdd.asaas}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'agendamento':
        return (
          <FlowBuilderAddAgendamentoModal
            open={openType}
            onSave={modalAdd.agendamento}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'grupo':
        return (
          <FlowBuilderAddGrupoModal
            open={openType}
            onSave={modalAdd.grupo}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
          />
        );
      case 'end':
        return (
          <FlowBuilderAddEndModal
            open={openType}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
          />
        );
      default:
        return <Fragment />;
    }
  };

  return <Fragment>{renderModal()}</Fragment>;
}