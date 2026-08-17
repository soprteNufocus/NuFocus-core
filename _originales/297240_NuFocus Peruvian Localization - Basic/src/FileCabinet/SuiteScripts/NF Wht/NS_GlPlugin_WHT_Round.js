
var log = {
  debug: function (title, description) {
    nlapiLogExecution("DEBUG", title, description);
  },
  error: function (title, description) {
    nlapiLogExecution("ERROR", title, description);
  }
}

function Transaction(recordContext) {
  this._record = recordContext;
  this.data = {
    'vendorbill': {
      'rate': 'exchangerate',
      'amount': 'grossamt'
    },
    'expensereport': {
      'rate': 'expensereportexchangerate',
      'amount': 'grossamt'
    }
  }
}
Transaction.prototype.isSupported = function () {
  var type = this._record.getRecordType();
  if (this.data[type]) return true;
  return false;
}

Transaction.prototype.getExRate = function () {

  var type = this._record.getRecordType();
  var field = this.data[type].rate;

  var rate = Number(this._record.getFieldValue(field));
  return rate;
}

Transaction.prototype.getAmounts = function () {
  var roundAmount = 0;
  var lineAmount = 0;

  var expenseCount = this._record.getLineItemCount('expense');

  for (var i = 1; i <= expenseCount; i++) {
    var isWhtLine = this._record.getLineItemValue('expense', 'custcol_ns_is_det_ret_line', i);
    var amount = this._record.getLineItemValue('expense', 'custcol_ns_round_det_ret', i);

    if ((isWhtLine == 'T' || isWhtLine == true) && Number(amount) != 0) {
      roundAmount += Number(amount);
      lineAmount += Number(this._record.getLineItemValue(
        'expense', this.data[this._record.getRecordType()].amount, i));
    }
  }


  var itemCount = this._record.getLineItemCount('item');

  for (var i = 1; i <= itemCount; i++) {
    var isWhtLine = this._record.getLineItemValue('item', 'custcol_ns_is_det_ret_line', i);
    var amount = this._record.getLineItemValue('item', 'custcol_ns_round_det_ret', i);
    if ((isWhtLine == 'T' || isWhtLine == true) && Number(amount) != 0) {
      roundAmount += Number(amount);
      lineAmount += Number(this._record.getLineItemValue(
        'item', this.data[this._record.getRecordType()].amount, i));
    }
  }

  return {
    round: roundAmount,
    amount: lineAmount
  };
}

Transaction.prototype.getWhtConfig = function () {
  var whtConfigSearch = nlapiCreateSearch(
    'customrecord_ns_config_wht',
    [
      ['custrecord_ns_tipo_wht', 'anyof', 1]
    ],
    [
      new nlobjSearchColumn('custrecord_ns_cuenta_dif_tc_wht'),
      new nlobjSearchColumn('custrecord_ns_cuenta_dif_tc_wht_win'),
      new nlobjSearchColumn('custrecord_ns_cuenta_wht'),
    ]
  );

  var resultSet = whtConfigSearch.runSearch().getResults(0, 1);

  if (resultSet.length > 0) {
    return {
      upAcc: resultSet[0].getValue('custrecord_ns_cuenta_dif_tc_wht_win'),
      downAcc: resultSet[0].getValue('custrecord_ns_cuenta_dif_tc_wht'),
      account: resultSet[0].getValue('custrecord_ns_cuenta_wht')

    }
  } else {
    return null;
  }

}

function customizeGlImpact(transactionRecord, standardLines, customLines, book) {

  try {

    log.debug('GlImpact.Debug', "-- Start Process --");

    var transaction = new Transaction(transactionRecord);

    if (!transaction.isSupported()) {
      log.debug('GlImpact.Debug', 'The Transaction type is not supported');
      return
    }
    log.debug('GlImpact.Debug', 'Transaction was loaded');

    var whtConfig = transaction.getWhtConfig();

    if (!whtConfig) {
      log.debug('GlImpact.Debug', 'The Det/Ret type is not config.');
      return
    }

    log.debug('GlImpact.Debug', 'Wht Cofing was loaded');


    var exRate = transaction.getExRate();

    var amounts = transaction.getAmounts();

    var amount = amounts.amount;
    var round = amounts.round;

    if (round === 0) {
      log.debug('GlImpact.Debug', 'The round amount is equal to 0.')
      return
    }

    log.debug('GlImpact.Debug', 'Round Amount : ' + round);
    log.debug('GlImpact.Debug', 'Wht Amount : ' + amount)

    round = 0;

    var glAmount = Math.round(exRate * round * 100) / 100;

    var totalAmount = Math.round(exRate * amount * 100) / 100;
    var integerAmount = Math.round(totalAmount);

    log.debug('GlImpact.Debug', 'Total Amount : ' + totalAmount);
    log.debug('GlImpact.Debug', 'Integer Amount : ' + integerAmount)

    var decimalAmount = integerAmount - totalAmount;

    decimalAmount = Math.round(decimalAmount * 100) / 100;
    log.debug('GlImpact.Debug', 'decimalAmount Amount : ' + decimalAmount)

    if (decimalAmount != 0) {
      glAmount += -1 * decimalAmount;
    }

    if (glAmount == 0)
      return

    var whtLine = customLines.addNewLine();
    whtLine.setAccountId(Number(whtConfig.account));
    whtLine.setMemo('Round');

    var roundLine = customLines.addNewLine();

    if (glAmount < 0) {

      roundLine.setMemo('Round (Loss)');
      roundLine.setAccountId(Number(whtConfig.downAcc));

      whtLine.setDebitAmount(Math.abs(glAmount));
      roundLine.setCreditAmount(Math.abs(glAmount));
    } else {

      roundLine.setMemo('Round (Gain)');
      roundLine.setAccountId(Number(whtConfig.upAcc));

      roundLine.setDebitAmount(Math.abs(glAmount));
      whtLine.setCreditAmount(Math.abs(glAmount));
    }

    log.debug('GlImpact.Debug', '-- End Process --');

  } catch (err) {
    log.error('PLugin.Error', err);
  }

}
