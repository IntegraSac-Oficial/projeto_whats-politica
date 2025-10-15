import { Dispatch, SetStateAction, useMemo } from 'react';
import { Fragment } from 'react/jsx-runtime';
import FlowBuilderAddHttpModal from '../FlowBuilderAddHttpModal';
import FlowBuilderAddIfNodeModal from '../FlowBuilderAddIfNodeModal';
import FlowBuilderAddInputNodeModal from '../FlowBuilderAddInputNodeModal';
import FlowBuilderAddLaneModal from '../FlowBuilderAddLaneModal';
import FlowBuilderAddSqlModal from '../FlowBuilderAddSqlModal';
import FlowBuilderAddTagModal from '../FlowBuilderAddTagModal';
import FlowBuilderTicketModal from '../FlowBuilderAddTicketModal';
import FlowBuilderCallFlowModal from '../FlowBuilderCallFlowModal';
import FlowBuilderIntervalModal from '../FlowBuilderIntervalModal';
import FlowBuilderMenuModal from '../FlowBuilderMenuModal';
import FlowBuilderRandomizerModal from '../FlowBuilderRandomizerModal';
import FlowBuilderSetVariableNodeModal from '../FlowBuilderSetVariableNodeModal';
import FlowBuilderSingleBlockModal from '../FlowBuilderSingleBlockModal';
// import FlowBuilderAddCarteiraModal from '../FlowBuilderAddCarteiraModal';
import FlowBuilderAddScheduleModal from '../FlowBuilderAddScheduleModal';
// import FlowBuilderStartNodeModal from '../FlowBuilderStartNodeModal';
// import FlowBuilderActiveMessageModal from '../FlowBuilderActiveMessageModal';
// import FlowBuilderAddMcpClientModal from '../FlowBuilderAddMcpClientModal';
import FlowBuilderAddIAAgentModal from '../FlowBuilderAddIAAgentModal';
import FlowBuilderAddClassifierModal from '../FlowBuilderAddClassifierModal';
import FlowBuilderAddAsaasModal from '../FlowBuilderAddAsaasModal';

interface IProps {
  currentModal: string | null;
  setCurrentModal: Dispatch<SetStateAction<string | null>>;
  openType: 'create' | 'edit' | null;
  modalAdd: any;
  dataNode: any;
  setOpenType: (openType: 'create' | 'edit' | null) => void;
  updateNode: (data: any) => void;
  variables: Record<string, string>;
  setVariables: Dispatch<SetStateAction<Record<string, string>>>;
}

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
}: IProps) {
  console.log('currentModal', currentModal);
  console.log('openType', openType);

  const onClose = (type: 'create' | 'edit' | null) => {
    setOpenType(type);
    setCurrentModal(null);
  };

  const modal = useMemo(() => {
    if (!dataNode) return <Fragment />;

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
            close={onClose}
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
        return (
          <FlowBuilderCallFlowModal
            open={openType}
            onSave={modalAdd.flow}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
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
            open={openType}
            onSave={modalAdd.input}
            data={dataNode}
            onUpdate={updateNode}
            close={onClose}
            variables={variables}
            setVariables={setVariables}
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
            open={openType}
            onSave={modalAdd.tag}
            data={dataNode}
            onUpdate={updateNode}
            onClose={onClose}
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
      // case 'carteira':
      //   return (
      //     <FlowBuilderAddCarteiraModal
      //       open={openType}
      //       onSave={modalAdd.carteira}
      //       data={dataNode}
      //       onUpdate={updateNode}
      //       close={onClose}
      //       variables={variables}
      //       setVariables={setVariables}
      //     />
      //   );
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
      default:
        return <Fragment />;
    }
  }, [currentModal, openType, dataNode]);

  return <Fragment>{modal}</Fragment>;
}