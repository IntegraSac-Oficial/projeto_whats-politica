import swaggerJsdoc from 'swagger-jsdoc';
import path from 'path';

// Função para gerar specs do Swagger
export async function generateSwaggerSpecs() {
  const companyName = process.env.COMPANY_NAME || process.env.APP_NAME || 'HelpChatsV2';
  
  const options = {
    definition: {
      openapi: '3.0.0',
      info: {
        title: `${companyName} - API Externa`,
        version: '1.0.0',
        description: `
Esta é a documentação oficial da API externa do sistema para integração via WhatsApp.

## 🔐 Autenticação

Todas as requisições devem incluir o header de autorização:
\`\`\`
Authorization: Bearer {seu_token}
\`\`\`

O token é obtido através do cadastro de WhatsApp no sistema.

## 📱 Formatos de Número Suportados

- **Individual**: \`5585999999999\` (será convertido para \`5585999999999@s.whatsapp.net\`)
- **Grupo**: \`120363044123456789\` (números com mais de 17 dígitos são tratados como grupos)

## 📊 Monitoramento

A API registra automaticamente o uso por empresa e tipo de mensagem enviada.

## 🚀 Começando

1. Obtenha seu token de acesso através do cadastro de WhatsApp
2. Verifique se sua empresa tem permissão para usar a API externa
3. Use os endpoints abaixo para enviar mensagens
        `,
      },
      servers: [
        {
          url: process.env.APP_URL || process.env.BACKEND_URL || 'http://localhost:8080',
          description: 'Servidor de Produção'
        },
        {
          url: 'http://localhost:8080',
          description: 'Servidor de Desenvolvimento'
        }
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Token de autenticação obtido através do cadastro de WhatsApp no sistema'
          }
        },
        schemas: {
          MessageRequest: {
            type: 'object',
            required: ['number', 'body'],
            properties: {
              number: {
                type: 'string',
                pattern: '^\\d+$',
                description: 'Número do destinatário no formato DDI+DDD+NÚMERO (ex: 558599999999)',
                example: '5585999999999'
              },
              body: {
                type: 'string',
                description: 'Conteúdo da mensagem',
                example: 'Olá! Como posso ajudar você hoje?'
              },
              userId: {
                oneOf: [
                  { type: 'string' },
                  { type: 'integer' }
                ],
                description: 'ID do usuário/atendente (opcional). Aceita string ou número. Se vazio, não atribui usuário.',
                example: '123'
              },
              queueId: {
                oneOf: [
                  { type: 'string' },
                  { type: 'integer' }
                ],
                description: 'ID da fila (opcional). Aceita string ou número. Se vazio, não atribui fila.',
                example: '456'
              },
              whatsappId: {
                type: 'integer',
                description: 'ID da instância WhatsApp (opcional)',
                example: 1
              },
              sendSignature: {
                type: 'boolean',
                description: 'Assinar mensagem com o nome do usuário (true/false)',
                example: false,
                default: false
              },
              closeTicket: {
                type: 'boolean',
                description: 'Encerrar o ticket automaticamente após envio (true/false)',
                example: false,
                default: false
              },
              noRegister: {
                type: 'boolean',
                description: 'Não registrar a mensagem no sistema (apenas enviar)',
                example: false,
                default: false
              },
              msdelay: {
                type: 'integer',
                description: 'Delay em milissegundos antes do envio',
                example: 1000,
                minimum: 0
              },
              quotedMsg: {
                type: 'object',
                description: 'Mensagem a ser citada/respondida (opcional)',
                properties: {
                  id: {
                    type: 'string',
                    description: 'ID da mensagem a ser citada',
                    example: 'msg_123456'
                  }
                }
              }
            }
          },
          ImageLinkRequest: {
            type: 'object',
            required: ['number', 'url'],
            properties: {
              number: {
                type: 'string',
                pattern: '^\\d+$',
                description: 'Número do destinatário (apenas números)',
                example: '5585999999999'
              },
              url: {
                type: 'string',
                format: 'uri',
                description: 'URL da imagem a ser enviada',
                example: 'https://exemplo.com/imagem.jpg'
              },
              caption: {
                type: 'string',
                description: 'Legenda da imagem (opcional)',
                example: 'Confira esta imagem!'
              },
              whatsappId: {
                type: 'integer',
                description: 'ID da instância WhatsApp (opcional)',
                example: 1
              },
              msdelay: {
                type: 'integer',
                description: 'Delay em milissegundos antes do envio',
                example: 1000
              }
            }
          },
          CheckNumberRequest: {
            type: 'object',
            required: ['number'],
            properties: {
              number: {
                type: 'string',
                pattern: '^\\d+$',
                description: 'Número a ser verificado (apenas números)',
                example: '5585999999999'
              }
            }
          },
          SuccessResponse: {
            type: 'object',
            properties: {
              status: {
                type: 'string',
                example: 'SUCCESS'
              }
            }
          },
          CheckNumberResponse: {
            type: 'object',
            properties: {
              existsInWhatsapp: {
                type: 'boolean',
                description: 'Se o número existe no WhatsApp',
                example: true
              },
              number: {
                type: 'string',
                description: 'Número verificado',
                example: '5585999999999'
              },
              numberFormatted: {
                type: 'string',
                description: 'Número formatado para WhatsApp',
                example: '5585999999999@s.whatsapp.net'
              }
            }
          },
          ErrorResponse: {
            type: 'object',
            properties: {
              error: {
                type: 'string',
                description: 'Descrição do erro',
                example: 'Invalid token'
              },
              message: {
                type: 'string',
                description: 'Mensagem detalhada do erro',
                example: 'Token de autenticação inválido ou expirado'
              }
            }
          },
          PollRequest: {
            type: 'object',
            required: ['number', 'name', 'options'],
            properties: {
              number: {
                type: 'string',
                pattern: '^\\d+$',
                description: 'Número do destinatário no formato DDI+DDD+NÚMERO',
                example: '5585999999999'
              },
              name: {
                type: 'string',
                description: 'Pergunta da enquete',
                example: 'Qual sua cor favorita?'
              },
              options: {
                type: 'array',
                items: {
                  type: 'string'
                },
                minItems: 2,
                maxItems: 12,
                description: 'Opções da enquete (mínimo 2, máximo 12)',
                example: ['Vermelho', 'Azul', 'Verde', 'Amarelo']
              },
              selectableCount: {
                type: 'integer',
                minimum: 1,
                default: 1,
                description: 'Quantidade de opções que podem ser selecionadas',
                example: 1
              },
              msdelay: {
                type: 'integer',
                minimum: 0,
                description: 'Delay em milissegundos antes do envio',
                example: 0
              }
            }
          },
          ButtonsRequest: {
            type: 'object',
            required: ['number', 'text', 'buttons'],
            properties: {
              number: {
                type: 'string',
                pattern: '^\\d+$',
                description: 'Número do destinatário no formato DDI+DDD+NÚMERO',
                example: '5585999999999'
              },
              text: {
                type: 'string',
                description: 'Texto da mensagem com botões',
                example: 'Escolha uma opção:'
              },
              buttons: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['id', 'displayText'],
                  properties: {
                    id: {
                      type: 'string',
                      description: 'ID único do botão',
                      example: 'btn_1'
                    },
                    displayText: {
                      type: 'string',
                      description: 'Texto exibido no botão',
                      example: 'Opção 1'
                    }
                  }
                },
                minItems: 1,
                maxItems: 3,
                description: 'Lista de botões (mínimo 1, máximo 3)'
              },
              footer: {
                type: 'string',
                description: 'Texto do rodapé (opcional)',
                example: 'Escolha uma das opções acima'
              },
              msdelay: {
                type: 'integer',
                minimum: 0,
                description: 'Delay em milissegundos antes do envio',
                example: 0
              }
            }
          },
          ListRequest: {
            type: 'object',
            required: ['number', 'text', 'buttonText', 'sections'],
            properties: {
              number: {
                type: 'string',
                pattern: '^\\d+$',
                description: 'Número do destinatário no formato DDI+DDD+NÚMERO',
                example: '5585999999999'
              },
              text: {
                type: 'string',
                description: 'Texto da mensagem com lista',
                example: 'Selecione uma opção:'
              },
              buttonText: {
                type: 'string',
                description: 'Texto do botão que abre a lista',
                example: 'Ver opções'
              },
              title: {
                type: 'string',
                description: 'Título da lista (opcional)',
                example: 'Menu Principal'
              },
              footer: {
                type: 'string',
                description: 'Texto do rodapé (opcional)',
                example: 'Escolha uma opção da lista'
              },
              sections: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['title', 'rows'],
                  properties: {
                    title: {
                      type: 'string',
                      description: 'Título da seção',
                      example: 'Categoria 1'
                    },
                    rows: {
                      type: 'array',
                      items: {
                        type: 'object',
                        required: ['id', 'title'],
                        properties: {
                          id: {
                            type: 'string',
                            description: 'ID único da linha',
                            example: 'row_1'
                          },
                          title: {
                            type: 'string',
                            description: 'Título da linha',
                            example: 'Opção 1'
                          },
                          description: {
                            type: 'string',
                            description: 'Descrição da linha (opcional)',
                            example: 'Descrição da opção 1'
                          }
                        }
                      },
                      minItems: 1,
                      maxItems: 10,
                      description: 'Linhas da seção (máximo 10 por seção)'
                    }
                  }
                },
                minItems: 1,
                maxItems: 10,
                description: 'Seções da lista (máximo 10 seções)'
              },
              msdelay: {
                type: 'integer',
                minimum: 0,
                description: 'Delay em milissegundos antes do envio',
                example: 0
              }
            }
          },
          StatusRequest: {
            type: 'object',
            required: ['number'],
            properties: {
              number: {
                type: 'string',
                pattern: '^\\d+$',
                description: 'Número do destinatário (para status, geralmente não usado)',
                example: '5585999999999'
              },
              body: {
                type: 'string',
                description: 'Texto do status',
                example: 'Meu status de hoje!'
              },
              mediaUrl: {
                type: 'string',
                format: 'uri',
                description: 'URL da mídia para o status (opcional)',
                example: 'https://exemplo.com/imagem.jpg'
              },
              backgroundColor: {
                type: 'string',
                pattern: '^#[0-9A-Fa-f]{6}$',
                description: 'Cor de fundo em hexadecimal (para status de texto)',
                example: '#FF5733'
              },
              font: {
                type: 'integer',
                minimum: 1,
                maximum: 5,
                description: 'Fonte do texto (1-5)',
                example: 1
              },
              msdelay: {
                type: 'integer',
                minimum: 0,
                description: 'Delay em milissegundos antes do envio',
                example: 0
              }
            }
          },
          LocationRequest: {
            type: 'object',
            required: ['number', 'latitude', 'longitude'],
            properties: {
              number: {
                type: 'string',
                pattern: '^\\d+$',
                description: 'Número do destinatário no formato DDI+DDD+NÚMERO',
                example: '5585999999999'
              },
              latitude: {
                type: 'number',
                format: 'double',
                description: 'Latitude da localização',
                example: -3.7172
              },
              longitude: {
                type: 'number',
                format: 'double',
                description: 'Longitude da localização',
                example: -38.5433
              },
              name: {
                type: 'string',
                description: 'Nome do local (opcional)',
                example: 'Minha Localização'
              },
              address: {
                type: 'string',
                description: 'Endereço do local (opcional)',
                example: 'Rua Exemplo, 123 - Fortaleza, CE'
              },
              msdelay: {
                type: 'integer',
                minimum: 0,
                description: 'Delay em milissegundos antes do envio',
                example: 0
              }
            }
          },
          StickerRequest: {
            type: 'object',
            required: ['number'],
            properties: {
              number: {
                type: 'string',
                pattern: '^\\d+$',
                description: 'Número do destinatário no formato DDI+DDD+NÚMERO',
                example: '5585999999999'
              },
              stickerUrl: {
                type: 'string',
                format: 'uri',
                description: 'URL do sticker (opcional, se não fornecer stickerBase64)',
                example: 'https://exemplo.com/sticker.webp'
              },
              stickerBase64: {
                type: 'string',
                description: 'Sticker em base64 (opcional, se não fornecer stickerUrl)',
                example: 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4...'
              },
              msdelay: {
                type: 'integer',
                minimum: 0,
                description: 'Delay em milissegundos antes do envio',
                example: 0
              }
            }
          },
          CreateGroupRequest: {
            type: 'object',
            required: ['subject', 'participants'],
            properties: {
              subject: {
                type: 'string',
                minLength: 1,
                maxLength: 255,
                description: 'Nome do grupo',
                example: 'Grupo de Teste'
              },
              participants: {
                type: 'array',
                items: {
                  type: 'string',
                  pattern: '^\\d+$',
                  description: 'Número do participante no formato DDI+DDD+NÚMERO'
                },
                minItems: 1,
                description: 'Array de números dos participantes (mínimo 1)',
                example: ['5585999999999', '5585888888888']
              },
              description: {
                type: 'string',
                maxLength: 1024,
                description: 'Descrição do grupo (opcional)',
                example: 'Grupo para testes da API'
              }
            }
          },
          UpdateGroupMembersRequest: {
            type: 'object',
            required: ['action', 'participants'],
            properties: {
              action: {
                type: 'string',
                enum: ['add', 'remove', 'promote', 'demote'],
                description: 'Ação a executar',
                example: 'add'
              },
              participants: {
                type: 'array',
                items: {
                  type: 'string',
                  pattern: '^\\d+$',
                  description: 'Número do participante no formato DDI+DDD+NÚMERO'
                },
                minItems: 1,
                description: 'Array de números dos participantes (mínimo 1)',
                example: ['5585999999999']
              }
            }
          },
          GroupMetadata: {
            type: 'object',
            properties: {
              id: {
                type: 'string',
                description: 'JID completo do grupo',
                example: '120363404845642390@g.us'
              },
              subject: {
                type: 'string',
                description: 'Nome do grupo',
                example: 'Grupo de Teste'
              },
              description: {
                type: 'string',
                description: 'Descrição do grupo',
                example: 'Grupo para testes'
              },
              participants: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: {
                      type: 'string',
                      description: 'JID do participante',
                      example: '5585999999999@s.whatsapp.net'
                    },
                    admin: {
                      type: 'string',
                      enum: ['admin', 'superadmin'],
                      description: 'Tipo de admin (se aplicável)',
                      example: 'admin'
                    },
                    isAdmin: {
                      type: 'boolean',
                      description: 'Se é admin',
                      example: true
                    },
                    isSuperAdmin: {
                      type: 'boolean',
                      description: 'Se é superadmin',
                      example: false
                    }
                  }
                },
                description: 'Lista de participantes do grupo'
              },
              size: {
                type: 'integer',
                description: 'Número total de participantes',
                example: 5
              },
              creation: {
                type: 'integer',
                description: 'Timestamp de criação do grupo',
                example: 1640995200
              },
              owner: {
                type: 'string',
                description: 'JID do dono do grupo',
                example: '5585999999999@s.whatsapp.net'
              }
            }
          },
          GroupMember: {
            type: 'object',
            properties: {
              id: {
                type: 'string',
                description: 'JID do membro',
                example: '5585999999999@s.whatsapp.net'
              },
              admin: {
                type: 'string',
                enum: ['admin', 'superadmin'],
                description: 'Tipo de admin (se aplicável)',
                example: 'admin'
              },
              isAdmin: {
                type: 'boolean',
                description: 'Se é admin',
                example: true
              },
              isSuperAdmin: {
                type: 'boolean',
                description: 'Se é superadmin',
                example: false
              }
            }
          },
          GroupMembersResponse: {
            type: 'object',
            properties: {
              success: {
                type: 'boolean',
                example: true
              },
              data: {
                type: 'object',
                properties: {
                  originalId: {
                    type: 'string',
                    description: 'ID original fornecido',
                    example: '120363404845642390'
                  },
                  groupId: {
                    type: 'string',
                    description: 'JID completo do grupo',
                    example: '120363404845642390@g.us'
                  },
                  subject: {
                    type: 'string',
                    description: 'Nome do grupo',
                    example: 'Grupo de Teste'
                  },
                  description: {
                    type: 'string',
                    description: 'Descrição do grupo',
                    example: 'Grupo para testes'
                  },
                  participants: {
                    type: 'array',
                    items: {
                      $ref: '#/components/schemas/GroupMember'
                    },
                    description: 'Lista completa de participantes'
                  },
                  admins: {
                    type: 'array',
                    items: {
                      $ref: '#/components/schemas/GroupMember'
                    },
                    description: 'Lista de administradores'
                  },
                  regularMembers: {
                    type: 'array',
                    items: {
                      $ref: '#/components/schemas/GroupMember'
                    },
                    description: 'Lista de membros regulares'
                  },
                  total: {
                    type: 'integer',
                    description: 'Total de participantes',
                    example: 10
                  },
                  totalAdmins: {
                    type: 'integer',
                    description: 'Total de administradores',
                    example: 2
                  },
                  totalRegular: {
                    type: 'integer',
                    description: 'Total de membros regulares',
                    example: 8
                  }
                }
              }
            }
          },
          CreateGroupResponse: {
            type: 'object',
            properties: {
              success: {
                type: 'boolean',
                example: true
              },
              message: {
                type: 'string',
                example: 'Group created successfully'
              },
              data: {
                type: 'object',
                properties: {
                  groupId: {
                    type: 'string',
                    description: 'JID completo do grupo criado',
                    example: '120363404845642390@g.us'
                  },
                  subject: {
                    type: 'string',
                    description: 'Nome do grupo',
                    example: 'Grupo de Teste'
                  },
                  description: {
                    type: 'string',
                    description: 'Descrição do grupo',
                    example: 'Grupo para testes da API'
                  },
                  participants: {
                    type: 'array',
                    items: {
                      $ref: '#/components/schemas/GroupMember'
                    },
                    description: 'Lista de participantes do grupo'
                  },
                  validParticipantsCount: {
                    type: 'integer',
                    description: 'Número de participantes válidos',
                    example: 3
                  },
                  invalidParticipantsCount: {
                    type: 'integer',
                    description: 'Número de participantes inválidos',
                    example: 0
                  },
                  invalidParticipants: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        participant: {
                          type: 'string',
                          description: 'Número do participante inválido'
                        },
                        error: {
                          type: 'string',
                          description: 'Motivo da invalidação'
                        }
                      }
                    },
                    description: 'Lista de participantes inválidos (se houver)'
                  }
                }
              }
            }
          },
          ListGroupsResponse: {
            type: 'object',
            properties: {
              success: {
                type: 'boolean',
                example: true
              },
              data: {
                type: 'array',
                items: {
                  $ref: '#/components/schemas/GroupMetadata'
                },
                description: 'Lista de grupos'
              },
              total: {
                type: 'integer',
                description: 'Total de grupos retornados',
                example: 10
              },
              limit: {
                type: 'integer',
                description: 'Limite de grupos solicitado',
                example: 50
              },
              offset: {
                type: 'integer',
                description: 'Offset para paginação',
                example: 0
              }
            }
          },
          UpdateGroupMembersResponse: {
            type: 'object',
            properties: {
              success: {
                type: 'boolean',
                example: true
              },
              message: {
                type: 'string',
                example: 'Members add operation completed'
              },
              data: {
                type: 'object',
                properties: {
                  originalId: {
                    type: 'string',
                    description: 'ID original fornecido',
                    example: '120363404845642390'
                  },
                  groupId: {
                    type: 'string',
                    description: 'JID completo do grupo',
                    example: '120363404845642390@g.us'
                  },
                  action: {
                    type: 'string',
                    enum: ['add', 'remove', 'promote', 'demote'],
                    description: 'Ação executada',
                    example: 'add'
                  },
                  participants: {
                    type: 'array',
                    items: {
                      type: 'string'
                    },
                    description: 'Lista de participantes processados',
                    example: ['5585999999999@s.whatsapp.net']
                  },
                  invalidParticipants: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        participant: {
                          type: 'string'
                        },
                        error: {
                          type: 'string'
                        }
                      }
                    },
                    description: 'Participantes inválidos (se houver)'
                  },
                  result: {
                    type: 'object',
                    description: 'Resultado da operação (estrutura varia conforme provider)'
                  }
                }
              }
            }
          }
        },
        responses: {
          UnauthorizedError: {
            description: 'Token de autenticação inválido ou ausente',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse'
                }
              }
            }
          },
          ForbiddenError: {
            description: 'Sem permissão para acessar este recurso',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse'
                }
              }
            }
          }
        }
      },
      security: [
        {
          bearerAuth: []
        }
      ]
    },
    apis: [
      path.join(__dirname, '../routes/apiRoutes.{ts,js}'),
      path.join(__dirname, '../routes/api/apiTicketRoutes.{ts,js}'),
      path.join(__dirname, '../routes/api/apiContactTagRoutes.{ts,js}'),
      path.join(__dirname, '../routes/api/apiGroupRoutes.{ts,js}'),
      path.join(__dirname, '../controllers/ApiController.{ts,js}')
    ]
  };

  return swaggerJsdoc(options);
}

// Exportar specs padrão para compatibilidade
export default generateSwaggerSpecs;

