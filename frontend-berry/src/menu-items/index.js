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

const menuItems = {
  items: [helpchatManagement, helpchatTickets, helpchatSales, helpchatCampaigns, helpchatAdmin, dashboard, application, forms, elements, samplePage, pages, utilities, support, other]
};

export default menuItems;
