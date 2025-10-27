import React from 'react';
import FlowBuilderNodeHeader from './index';

const withNodeHeader = (Component) => (props) => {
  const { id, data } = props || {};
  return (
    <div className="node-header-parent" style={{ position: 'relative', display: 'inline-block' }}>
      <FlowBuilderNodeHeader
        id={id}
        name={data?.label}
        onUpdateLabel={data?.onUpdateLabel}
        onDelete={data?.onDelete}
        onDuplicate={data?.onDuplicate}
      />
      <Component {...props} />
    </div>
  );
};

export default withNodeHeader;