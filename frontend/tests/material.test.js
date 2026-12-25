import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { apexApi } from '../lib/apexApi';
import { apexConfig } from '../lib/apexConfig';

beforeEach(() => {
  globalThis.localStorage = { getItem: () => JSON.stringify('tok'), setItem() {}, removeItem() {} };
  apexConfig.emachine.writesEnabled = true;
});
afterEach(() => vi.restoreAllMocks());

it('adds a material with its description, CostCodeID and CategoryID', async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ Id: 10000060 })));
  globalThis.fetch = fetchMock;
  const id = await apexApi.master.createMaterial({ description: 'Test-Mat', costCodeId: '10000337', categoryId: '10000000' });
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe('https://emachine.instantar.io/datamodel/api/materials_master');
  expect(init.method).toBe('POST');
  expect(init.body).toBe('description=Test-Mat&CostCodeID=10000337&CategoryID=10000000');
  expect(id).toBe(10000060);
});

it('returns null when the response has no Id, so the caller can find it by reloading the list', async () => {
  globalThis.fetch = vi.fn().mockResolvedValue(new Response('{}'));
  expect(await apexApi.master.createMaterial({ description: 'x', costCodeId: '1', categoryId: '2' })).toBeNull();
});

it('trims the name and refuses an empty name, missing category or missing type without sending anything', async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response('{}'));
  globalThis.fetch = fetchMock;
  await apexApi.master.createMaterial({ description: '  Wood  door ', costCodeId: '10000337', categoryId: '5' });
  expect(fetchMock.mock.calls[0][1].body).toBe('description=Wood++door&CostCodeID=10000337&CategoryID=5');
  await expect(apexApi.master.createMaterial({ description: '   ', costCodeId: '1', categoryId: '5' })).rejects.toThrow(/material name/);
  await expect(apexApi.master.createMaterial({ description: 'a', costCodeId: '1', categoryId: '' })).rejects.toThrow(/category/);
  await expect(apexApi.master.createMaterial({ description: 'a', costCodeId: '', categoryId: '5' })).rejects.toThrow(/type/);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('sends nothing when saving to eMachine is turned off', async () => {
  apexConfig.emachine.writesEnabled = false;
  globalThis.fetch = vi.fn();
  await expect(apexApi.master.createMaterial({ description: 'a', costCodeId: '1', categoryId: '2' })).rejects.toThrow(/Read-only mode/);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

it('adds a material category by name (Category + who created it) and reads categories by name with their Id', async () => {
  const fetchMock = vi.fn().mockImplementation(async (url) => new Response(JSON.stringify(
    String(url).includes('model_query') ? [{ Id: 10000000, Category: 'Studs' }] : { Id: 10000001 },
  )));
  globalThis.fetch = fetchMock;
  expect(await apexApi.master.createMaterialCategory({ description: ' Doors ', user: 'a@b.com' })).toBe(10000001);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe('https://emachine.instantar.io/datamodel/api/material_category');
  expect(init.body).toBe('Category=Doors&CreatedById=a%40b.com&LastModifiedById=a%40b.com');
  await expect(apexApi.master.createMaterialCategory({ description: ' ' })).rejects.toThrow(/category name/);
  expect(await apexApi.master.materialCategories()).toEqual([{ id: '10000000', label: 'Studs' }]);
});

it('never creates a tag without a job', async () => {
  globalThis.fetch = vi.fn();
  await expect(apexApi.tags.create({ id: 'new', jobNo: ' ', labor: [], materials: [], equipment: [], expenses: [], issues: [] })).rejects.toThrow(/Select a job/);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
