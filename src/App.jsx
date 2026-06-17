import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Router, Switch, Route } from 'wouter';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Expenses from './pages/Expenses.jsx';
import ExpenseDetail from './pages/ExpenseDetail.jsx';
import ExpenseNew from './pages/ExpenseNew.jsx';
import Import from './pages/Import.jsx';
import { Toaster } from './components/ui.jsx';

const qc = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <Router>
        <Layout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/expenses" component={Expenses} />
            <Route path="/expenses/new" component={ExpenseNew} />
            <Route path="/expenses/:id" component={ExpenseDetail} />
            <Route path="/import" component={Import} />
          </Switch>
        </Layout>
      </Router>
      <Toaster />
    </QueryClientProvider>
  );
}
