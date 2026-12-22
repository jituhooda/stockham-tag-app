import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { CostTab } from '../pages/tabs/CostTab';
import { newTag } from '../services/tagModel';

vi.mock('../routes/router', () => ({
  tagPath: (id, tab, sub) => `/tags/${id}/${tab}/${sub}`,
}));
vi.mock('../hooks/useMasterData', () => ({
  useMasterData: () => ({ data: { NC_REG: 100 }, loading: false, error: '' }),
}));

it('shows a Summary tab and summarizes unsaved amounts without claiming material and equipment costs', () => {
  const tag = {
    ...newTag(), id: '1',
    labor: [{ tradeId: '1', regular: '2', overtime: '', doubleTime: '' }],
    expenses: [{ amount: '25' }],
    materials: [{ qty: '5' }],
    equipment: [{ qty: '1' }],
  };
  const html = renderToStaticMarkup(<MemoryRouter><CostTab tag={tag} sub="summary" readOnly /></MemoryRouter>);
  expect(html).toContain('href="/tags/1/cost/summary"');
  expect(html).toContain('Estimated total');
  expect(html).toContain('$225.00');
  expect(html).toContain('Material and equipment costs are not available');
});
