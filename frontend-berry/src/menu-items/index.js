import dashboard from './dashboard';
import application from './application';
import forms from './forms';
import elements from './elements';
import samplePage from './sample-page';
import pages from './pages';
import utilities from './utilities';
import support from './support';
import other from './other';
import helpchatManagement, { helpchatTickets, helpchatSales, helpchatCampaigns, helpchatAdmin } from './helpchat';

// ==============================|| MENU ITEMS ||============================== //

const helpchatItems = [helpchatManagement, helpchatTickets, helpchatSales, helpchatCampaigns, helpchatAdmin];
const berryDevItems = import.meta.env.VITE_DEV_MENU === 'true'
  ? [dashboard, application, forms, elements, samplePage, pages, utilities, support, other]
  : [];

const menuItems = {
  items: [...helpchatItems, ...berryDevItems]
};

export default menuItems;
