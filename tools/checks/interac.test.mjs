import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDonationAmount, bankAmount, donationMessage } from '../../public/assets/js/features/interac.js';

test('Montants français et décimaux exacts, sans arrondir', () => {
  for (const [input, cents, bank] of [['25,50', 2550, '25.50'], [' 25.5 ', 2550, '25.50'], ['0,01', 1, '0.01'], ['10', 1000, '10.00'], ['0002.10', 210, '2.10']]) {
    assert.equal(parseDonationAmount(input), cents);
    assert.equal(bankAmount(cents), bank);
  }
});

test('Refus des montants ambigus, négatifs, nuls et trop précis', () => {
  for (const input of ['', ' ', '0', '0.00', '-5', '+5', '1e3', '1 000', '1,000', '0.001', 'Infinity', 'NaN', '25 CAD', '2.3.4', '9007199254740993', null, 25, []]) {
    assert.equal(parseDonationAmount(input), null, String(input));
  }
  for (const invalid of [0, -1, NaN, Infinity, 2.5, '25']) assert.throws(() => bankAmount(invalid));
});

test('Message facultatif et caractères de contrôle exclus', () => {
  assert.equal(donationMessage('', ''), 'Don');
  assert.equal(donationMessage('  Anne  Marie ', 'Tremblay'), 'Don - Anne Marie Tremblay');
  assert.equal(donationMessage('Jean\r\n', 'Dupont\0'), 'Don - Jean Dupont');
  assert.equal(donationMessage('A'.repeat(80), ''), 'Don - ' + 'A'.repeat(50));
});
