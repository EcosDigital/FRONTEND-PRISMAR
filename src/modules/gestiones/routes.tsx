import TicketsPage from './pages/searchTickets.tsx';
import { Route } from 'react-router-dom';

export const GestionesRoutes = () => {
  return (
    <>
      <Route path="/gestiones/search-tickets" element={<TicketsPage />} />
    </>
  );
};