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
  IconBuildingStore,
  IconPalette,
  IconHome,
  IconReportAnalytics,
  IconDeviceDesktopAnalytics,
  IconBolt,
  IconShoppingCart,
  IconReceipt,
  IconTrendingUp,
  IconList,
  IconUsersGroup,
  IconSpeakerphone,
  IconAdjustments,
  IconServer,
  IconPaperclip,
  IconCode,
  IconPlugConnected,
  IconBuildingSkyscraper,
  IconRobot
} from '@tabler/icons-react';

// ==============================|| MENU ITEMS - GERÊNCIA ||============================== //

const helpchatManagement = {
  id: 'helpchat-management',
  title: 'Gerência',
  type: 'group',
  children: [
    {
      id: 'hc-management',
      title: 'Gerência',
      type: 'collapse',
      icon: IconHome,
      children: [
        {
          id: 'hc-dashboard',
          title: 'Dashboard',
          type: 'item',
          url: '/helpchat/dashboard',
          icon: IconDashboard,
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
          id: 'hc-realtime',
          title: 'Painel',
          type: 'item',
          url: '/helpchat/moments',
          icon: IconDeviceDesktopAnalytics,
          breadcrumbs: false
        }
      ]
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
          id: 'hc-tickets',
          title: 'Atendimentos',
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
          id: 'hc-kanban',
          title: 'Kanban',
          type: 'item',
          url: '/helpchat/kanban',
          icon: IconLayoutKanban,
          breadcrumbs: false
        },
        {
          id: 'hc-contacts',
          title: 'Contatos',
          type: 'item',
          url: '/helpchat/contacts',
          icon: IconAddressBook,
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
          id: 'hc-tags',
          title: 'Tags',
          type: 'item',
          url: '/helpchat/tags',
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
        }
      ]
    }
  ]
};

// ==============================|| MENU ITEMS - VENDAS ||============================== //

export const helpchatSales = {
  id: 'helpchat-sales',
  title: 'Vendas',
  type: 'group',
  children: [
    {
      id: 'hc-sales-group',
      title: 'Vendas',
      type: 'collapse',
      icon: IconBuildingStore,
      children: [
        {
          id: 'hc-catalog',
          title: 'Catálogo',
          type: 'item',
          url: '/helpchat/catalog',
          icon: IconShoppingCart,
          breadcrumbs: false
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
          id: 'hc-pipeline',
          title: 'Pipeline',
          type: 'item',
          url: '/helpchat/pipeline',
          icon: IconTrendingUp,
          breadcrumbs: false
        }
      ]
    }
  ]
};

// ==============================|| MENU ITEMS - CAMPANHAS ||============================== //

export const helpchatCampaigns = {
  id: 'helpchat-campaigns',
  title: 'Campanhas',
  type: 'group',
  children: [
    {
      id: 'hc-campaigns-group',
      title: 'Campanhas',
      type: 'collapse',
      icon: IconSpeakerphone,
      children: [
        {
          id: 'hc-campaigns-list',
          title: 'Lista de Campanhas',
          type: 'item',
          url: '/helpchat/campaigns',
          icon: IconList,
          breadcrumbs: false
        },
        {
          id: 'hc-contact-lists',
          title: 'Listas de Contatos',
          type: 'item',
          url: '/helpchat/contact-lists',
          icon: IconUsersGroup,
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
          id: 'hc-queues',
          title: 'Filas',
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
          breadcrumbs: false
        },
        {
          id: 'hc-files',
          title: 'Arquivos',
          type: 'item',
          url: '/helpchat/files',
          icon: IconPaperclip,
          breadcrumbs: false
        },
        {
          id: 'hc-prompts',
          title: 'Prompts IA',
          type: 'item',
          url: '/helpchat/prompts',
          icon: IconRobot,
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
          id: 'hc-whitelabel',
          title: 'Whitelabel',
          type: 'item',
          url: '/helpchat/whitelabel',
          icon: IconPalette,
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
          breadcrumbs: false
        }
      ]
    }
  ]
};

export default helpchatManagement;
