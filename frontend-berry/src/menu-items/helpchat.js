// assets
import {
  IconDashboard,
  IconMessage,
  IconAddressBook,
  IconBrandWhatsapp,
  IconUsers,
  IconTags,
  IconMessageCircle,
  IconSitemap,
  IconCalendarEvent,
  IconLayoutKanban,
  IconSettings,
  IconListDetails,
  IconBell,
  IconCreditCard,
  IconHelp,
  IconReportAnalytics,
  IconBolt,
  IconShoppingCart,
  IconReceipt,
  IconTrendingUp,
  IconList,
  IconUsersGroup,
  IconSpeakerphone,
  IconAdjustments,
  IconServer,
  IconCode,
  IconPlugConnected,
  IconBuildingSkyscraper,
  IconChartBar,
  IconCash,
  IconFileInvoice,
  IconClipboardList,
  IconShieldCheck,
  IconMap2,
  IconFileDescription,
  IconBuilding,
  IconBriefcase,
  IconCrown,
  IconChecklist
} from '@tabler/icons-react';

// ==============================|| MENU ITEMS - DASHBOARD (PRINCIPAL) ||============================== //

const helpchatManagement = {
  id: 'helpchat-dashboard',
  title: 'Dashboard',
  type: 'group',
  children: [
    {
      id: 'hc-dashboard',
      title: 'Dashboard',
      type: 'item',
      url: '/helpchat/dashboard',
      icon: IconDashboard,
      breadcrumbs: false
    }
  ]
};

// ==============================|| MENU ITEMS - ATENDIMENTOS ||============================== //

export const helpchatTickets = {
  id: 'helpchat-tickets',
  title: 'Atendimentos',
  type: 'group',
  children: [
    {
      id: 'hc-tickets-group',
      title: 'Atendimentos',
      type: 'collapse',
      icon: IconMessage,
      children: [
        {
          id: 'hc-chamados',
          title: 'Atendimentos',
          type: 'item',
          url: '/helpchat/atendimentos',
          icon: IconClipboardList,
          breadcrumbs: false
        },
        {
          id: 'hc-pipeline',
          title: 'Pipeline de Conquista',
          type: 'item',
          url: '/helpchat/pipeline',
          icon: IconTrendingUp,
          breadcrumbs: false
        },
        {
          id: 'hc-proposicoes',
          title: 'Proposições',
          type: 'item',
          url: '/helpchat/proposicoes',
          icon: IconFileDescription,
          breadcrumbs: false
        },
        {
          id: 'hc-attendance-categories',
          title: 'Categorias',
          type: 'item',
          url: '/helpchat/attendance-categories',
          icon: IconTags,
          breadcrumbs: false
        },
        {
          id: 'hc-help',
          title: 'Ajuda',
          type: 'item',
          url: '/helpchat/help',
          icon: IconHelp,
          breadcrumbs: false
        },
        {
          id: 'hc-agenda',
          title: 'Agenda',
          type: 'item',
          url: '/helpchat/agenda',
          icon: IconCalendarEvent,
          breadcrumbs: false
        },
        {
          id: 'hc-tarefas',
          title: 'Tarefas',
          type: 'item',
          url: '/helpchat/tarefas',
          icon: IconChecklist,
          breadcrumbs: false
        },
        {
          id: 'hc-relatorios-politicos',
          title: 'Relatórios',
          type: 'item',
          url: '/helpchat/relatorios',
          icon: IconReportAnalytics,
          breadcrumbs: false
        }
      ]
    }
  ]
};


// ==============================|| MENU ITEMS - WHATSAPP ||============================== //

export const helpchatWhatsapp = {
  id: 'helpchat-whatsapp',
  title: 'WhatsApp',
  type: 'group',
  children: [
    {
      id: 'hc-whatsapp-group',
      title: 'WhatsApp',
      type: 'collapse',
      icon: IconBrandWhatsapp,
      children: [
        {
          id: 'hc-whatsapp-dashboard',
          title: 'Dashboard WhatsApp',
          type: 'item',
          url: '/helpchat/whatsapp-dashboard',
          icon: IconChartBar,
          breadcrumbs: false
        },
        {
          id: 'hc-tickets',
          title: 'Conversas',
          type: 'item',
          url: '/helpchat/tickets',
          icon: IconMessageCircle,
          breadcrumbs: false
        },
        {
          id: 'hc-quick-replies',
          title: 'Respostas Rápidas',
          type: 'item',
          url: '/helpchat/quick-replies',
          icon: IconBolt,
          breadcrumbs: false
        },
        {
          id: 'hc-schedules',
          title: 'Agendamentos',
          type: 'item',
          url: '/helpchat/schedules',
          icon: IconCalendarEvent,
          breadcrumbs: false
        },
        {
          id: 'hc-kanban',
          title: 'Kanban',
          type: 'item',
          url: '/helpchat/kanban',
          icon: IconLayoutKanban,
          breadcrumbs: false
        },
        {
          id: 'hc-reports',
          title: 'Relatórios',
          type: 'item',
          url: '/helpchat/reports',
          icon: IconReportAnalytics,
          breadcrumbs: false
        },
        {
          id: 'hc-reports-productivity',
          title: 'Produtividade',
          type: 'item',
          url: '/helpchat/reports/productivity',
          icon: IconTrendingUp,
          breadcrumbs: false
        }
      ]
    }
  ]
};

// ==============================|| MENU ITEMS - MAPA ||============================== //

export const helpchatMapa = {
  id: 'helpchat-mapa',
  title: 'Mapa',
  type: 'group',
  children: [
    {
      id: 'hc-mapa-group',
      title: 'Mapa',
      type: 'collapse',
      icon: IconMap2,
      children: [
        {
          id: 'hc-mapa-interativo',
          title: 'Mapa Interativo',
          type: 'item',
          url: '/helpchat/mapa-interativo',
          icon: IconMap2,
          breadcrumbs: false
        },
        {
          id: 'hc-mapa-config',
          title: 'Configurações do Mapa',
          type: 'item',
          url: '/helpchat/mapa-config',
          icon: IconSettings,
          breadcrumbs: false
        }
      ]
    }
  ]
};

// ==============================|| MENU ITEMS - CONTATOS ||============================== //

export const helpchatContatos = {
  id: 'helpchat-contatos',
  title: 'Contatos',
  type: 'group',
  children: [
    {
      id: 'hc-contatos-group',
      title: 'Contatos',
      type: 'collapse',
      icon: IconUsersGroup,
      children: [
        {
          id: 'hc-contacts',
          title: 'Todos os Contatos',
          type: 'item',
          url: '/helpchat/contacts',
          icon: IconAddressBook,
          breadcrumbs: false
        },
        {
          id: 'hc-organizacoes',
          title: 'Organizações',
          type: 'item',
          url: '/helpchat/organizacoes',
          icon: IconBuilding,
          breadcrumbs: false
        },
        {
          id: 'hc-profissoes',
          title: 'Profissões',
          type: 'item',
          url: '/helpchat/profissoes',
          icon: IconBriefcase,
          breadcrumbs: false
        },
        {
          id: 'hc-tags',
          title: 'Tags',
          type: 'item',
          url: '/helpchat/tags',
          icon: IconTags,
          breadcrumbs: false
        },
        {
          id: 'hc-tratamentos',
          title: 'Tratamentos',
          type: 'item',
          url: '/helpchat/tratamentos',
          icon: IconCrown,
          breadcrumbs: false
        }
      ]
    }
  ]
};

// ==============================|| MENU ITEMS - ADMINISTRAÇÃO ||============================== //

export const helpchatAdmin = {
  id: 'helpchat-admin',
  title: 'Administração',
  type: 'group',
  children: [
    {
      id: 'hc-admin-group',
      title: 'Administração',
      type: 'collapse',
      icon: IconAdjustments,
      children: [
        {
          id: 'hc-announcements',
          title: 'Informativos',
          type: 'item',
          url: '/helpchat/announcements',
          icon: IconBell,
          breadcrumbs: false
        },
        {
          id: 'hc-messages-api',
          title: 'API de Mensagens',
          type: 'item',
          url: '/helpchat/messages-api',
          icon: IconCode,
          breadcrumbs: false
        },
        {
          id: 'hc-users',
          title: 'Usuários',
          type: 'item',
          url: '/helpchat/users',
          icon: IconUsers,
          breadcrumbs: false
        },
        {
          id: 'hc-functions',
          title: 'Funções',
          type: 'item',
          url: '/helpchat/functions',
          icon: IconShieldCheck,
          breadcrumbs: false
        },
        {
          id: 'hc-queues',
          title: 'Departamentos',
          type: 'item',
          url: '/helpchat/queues',
          icon: IconListDetails,
          breadcrumbs: false
        },
        {
          id: 'hc-flowbuilder',
          title: 'Flow Builder',
          type: 'item',
          url: '/helpchat/flowbuilder',
          icon: IconSitemap,
          breadcrumbs: false
        },
        {
          id: 'hc-integrations',
          title: 'Integrações',
          type: 'item',
          url: '/helpchat/integrations',
          icon: IconPlugConnected,
          breadcrumbs: false
        },
        {
          id: 'hc-connections',
          title: 'Conexões',
          type: 'item',
          url: '/helpchat/connections',
          icon: IconBrandWhatsapp,
          breadcrumbs: false
        },
        {
          id: 'hc-all-connections',
          title: 'Todas Conexões',
          type: 'item',
          url: '/helpchat/admin-connections',
          icon: IconServer,
          breadcrumbs: false,
          superOnly: true
        },
        {
          id: 'hc-orders',
          title: 'Pedidos',
          type: 'item',
          url: '/helpchat/orders',
          icon: IconReceipt,
          breadcrumbs: false
        },
        {
          id: 'hc-campaigns-list',
          title: 'Campanhas',
          type: 'item',
          url: '/helpchat/campaigns',
          icon: IconSpeakerphone,
          breadcrumbs: false
        },
        {
          id: 'hc-contact-lists',
          title: 'Listas de Contatos',
          type: 'item',
          url: '/helpchat/contact-lists',
          icon: IconList,
          breadcrumbs: false
        },
        {
          id: 'hc-settings',
          title: 'Configurações',
          type: 'item',
          url: '/helpchat/settings',
          icon: IconSettings,
          breadcrumbs: false
        },
        {
          id: 'hc-subscription',
          title: 'Assinatura',
          type: 'item',
          url: '/helpchat/subscription',
          icon: IconCreditCard,
          breadcrumbs: false
        },
        {
          id: 'hc-companies',
          title: 'Empresas',
          type: 'item',
          url: '/helpchat/companies',
          icon: IconBuildingSkyscraper,
          breadcrumbs: false,
          superOnly: true
        },
        {
          id: 'hc-gateway-settings',
          title: 'Gateway de Pagamento',
          type: 'item',
          url: '/helpchat/gateway-settings',
          icon: IconCash,
          breadcrumbs: false,
          superOnly: true
        },
        {
          id: 'hc-invoices-admin',
          title: 'Faturas',
          type: 'item',
          url: '/helpchat/invoices-admin',
          icon: IconFileInvoice,
          breadcrumbs: false,
          superOnly: true
        }
      ]
    }
  ]
};

// ==============================|| MENU ITEMS - DOAÇÕES ||============================== //

export const helpchatDoacoes = {
  id: 'helpchat-doacoes',
  title: 'Doações',
  type: 'group',
  children: [
    {
      id: 'hc-doacoes',
      title: 'Doações',
      type: 'item',
      url: '/helpchat/doacoes',
      icon: IconCash,
      breadcrumbs: false
    }
  ]
};

export default helpchatManagement;
