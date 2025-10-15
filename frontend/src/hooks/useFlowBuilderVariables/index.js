import { useQuery } from 'react-query';
import { useEffect, useMemo, useState } from 'react';
import { SYSTEM_VARIABLES_LIST } from '../../constants/systemVariables';
import api from '../../services/api';

export default function useFlowBuilderVariables({
  flowBuilderId,
}) {
  const { data: flow, refetch: refetchFlow, isLoading, error } = useQuery(
    ['flowbuilder-variables', flowBuilderId],
    async () => {
      const { data } = await api.get(
        `/flowbuilder/${flowBuilderId}`,
      );

      return data.flow;
    },
    {
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchInterval: false,
      refetchOnReconnect: false,
      staleTime: 0,
      enabled: !!flowBuilderId,
    }
  );

  const initialVariables = useMemo(() => {
    // Criando objeto com as variáveis do sistema
    const systemVariables = SYSTEM_VARIABLES_LIST.reduce(
      (acc, key) => {
        acc[key] = '';
        return acc;
      },
      {},
    );

    // Verificando se existe uma variável duplicada
    if (flow?.variables) {
      if (
        Object.keys(flow.variables).some(key =>
          SYSTEM_VARIABLES_LIST.includes(key),
        )
      ) {
        throw new Error(
          `Não é possível sobrescrever as variáveis do sistema, existe uma variável duplicada salva no banco: ${Object.keys(
            flow.variables,
          )
            .filter(key => SYSTEM_VARIABLES_LIST.includes(key))
            .join(', ')}`,
        );
      }

      // Retornando o objeto com as variáveis do sistema e as variáveis do flow
      return {
        ...systemVariables,
        ...flow.variables,
      };
    }

    // Retornando o objeto com as variáveis do sistema
    return systemVariables;
  }, [flow]);

  const [variables, setVariables] = useState(initialVariables);

  useEffect(() => {
    setVariables(initialVariables);
  }, [initialVariables]);

  return { variables, setVariables, refetchFlow, isLoading, error };
}