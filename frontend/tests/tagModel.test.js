import { expect, it } from 'vitest';
import { divisionCodes, fixed, isEditable, jobInDivisions, newTag, plain } from '../services/tagModel';

it('formats numbers like the paper tag', () => {
  expect(fixed(7)).toBe('7.00');
  expect(fixed('35')).toBe('35.00');
  expect(fixed(null)).toBe('');
  expect(plain('2.0')).toBe('2');
});

it('only Draft and Rejected tags are editable', () => {
  expect(isEditable({ status: 'Draft' })).toBe(true);
  expect(isEditable({ status: 'draft' })).toBe(true);
  expect(isEditable({ status: 'Signed' })).toBe(false);
  expect(newTag().status).toBe('Draft');
});

it('matches a job to the user\'s divisions when its Division contains one', () => {
  expect(jobInDivisions('ACT', ['ACT'])).toBe(true);
  expect(jobInDivisions("DFH','act", ['ACT'])).toBe(true);
  expect(jobInDivisions('DFH', ['ACT', 'DW'])).toBe(false);
  expect(jobInDivisions('', ['ACT'])).toBe(false);
  expect(jobInDivisions('ACT', [])).toBe(false);
  // The user's own Division value can carry extra codes too.
  expect(jobInDivisions('DW', ['DW,NONE'])).toBe(true);
  expect(jobInDivisions('DW', ["DW','NONE"])).toBe(true);
  expect(jobInDivisions('NONE', ['DW,NONE'])).toBe(false);
  expect(divisionCodes(["DFH', 'act", 'NONE'])).toEqual(['DFH', 'ACT']);
});
