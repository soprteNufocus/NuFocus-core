
var Log = {
  debug: function (title, description) {
    nlapiLogExecution("DEBUG", title, description);
  },
  error: function (title, description) {
    nlapiLogExecution("ERROR", title, description);
  }
}

var DetractionModule = {
  getPurchaseAccount: function () {

    var detractionSearch = nlapiCreateSearch(
      'customrecord_4601_witaxtype',
      [
        ['custrecord_4601_wtt_name', 'contains', 'DET']
      ],
      [
        new nlobjSearchColumn('custrecord_4601_wtt_purcaccount')
      ]
    );

    var resultSet = detractionSearch.runSearch().getResults(0, 1);

    return resultSet[0].getValue('custrecord_4601_wtt_purcaccount');

  }
}


function Transaction(recordContext) {
  this._record = recordContext;
  var currencyMap = {};
  var currencySearch = nlapiCreateSearch(
    'currency',
    null,
    [
      new nlobjSearchColumn('internalid'),
      new nlobjSearchColumn('symbol')
    ]
  );
  currencySearch.runSearch().forEachResult(function (line) {
    currencyMap[line.getValue('internalid')] = line.getValue('symbol');
    return true;
  });
  this._currencies = currencyMap;

  this._books = null;
  var nsContext = nlapiGetContext();
  var isOneworld = nsContext.getFeature('SUBSIDIARIES');
  var isMultiBook = nsContext.getFeature('MULTIBOOK');

  if ((isOneworld == true || isOneworld == 'T') && (isMultiBook == true || isMultiBook == 'T')) {
    var bookMap = {};
    var bookSubsidiarySearch = nlapiCreateSearch(
      'subsidiary',
      [
        ['internalid', 'anyof', this._record.getFieldValue('subsidiary')]
      ],
      [
        new nlobjSearchColumn('accountingbookcurrency'),
        new nlobjSearchColumn('accountingbook')
      ]
    );
    bookSubsidiarySearch.runSearch().forEachResult(function (line) {
      bookMap[line.getValue('accountingbook')] = line.getValue('accountingbookcurrency');
      return true;
    });
    this._books = bookMap;
  }
}

Transaction.prototype.isDetractionFeatureEnabled = function () {

  var filters = [
    ['internalid', 'anyof', 10],
  ];
  var nsContext = nlapiGetContext();
  var isOneworld = nsContext.getFeature('SUBSIDIARIES');

  if (isOneworld == true || isOneworld == 'T') {
    filters.push('AND');
    filters.push(['custrecord_ns_feature_subsidiary', 'anyof', this._record.getFieldValue('subsidiary')])
  }

  var featureSearch = nlapiCreateSearch(
    'customrecord_ns_features',
    filters,
    [
      new nlobjSearchColumn('internalid'),
    ]
  ).runSearch().getResults(0, 5);

  if (featureSearch.length > 0)
    return true;

  return false;
}

Transaction.prototype.isTheCompanyCurrencyPeruvian = function () {
  var nsContext = nlapiGetContext();
  var isOneworld = nsContext.getFeature('SUBSIDIARIES');
  var currency = null;
  if (isOneworld == true || isOneworld == 'T') {
    currency = nlapiLookupField('subsidiary', this._record.getFieldValue('subsidiary'), 'currency');
  } else {
    var companyInf = nlapiLoadConfiguration('companyinformation');
    currency = companyInf.getFieldValue('basecurrency');
  }
  if (this._currencies[currency] == 'PEN')
    return true;

  return false;
}

Transaction.prototype.isCurrencyPeruvian = function () {
  var currency = this._record.getFieldValue('currency');
  if (this._currencies[currency] == 'PEN')
    return true;

  return false;
}

Transaction.prototype.isBookCurrencyPeruvian = function (currentBook) {
  var currency = this._books[currentBook];
  if (this._currencies[currency] == 'PEN')
    return true;

  return false;
}

Transaction.prototype.getDetractionAmount = function () {

  var exRate = this._record.getFieldValue('exchangerate');

  var detractionAmount = 0;

  var expenseCount = this._record.getLineItemCount('expense');

  for (var i = 1; i <= expenseCount; i++) {
    var isDetractionLine = this._record.getLineItemValue('expense', 'custcol_4601_witaxline_exp', i);
    var lineAmount = this._record.getLineItemValue('expense', 'grossamt', i);
    if (isDetractionLine == 'T' || isDetractionLine == 'R')
      detractionAmount += Number(lineAmount);
  }

  var itemCount = this._record.getLineItemCount('item');
  for (var i = 1; i <= itemCount; i++) {
    var isDetractionLine = this._record.getLineItemValue('item', 'custcol_4601_witaxline', i);
    var lineAmount = this._record.getLineItemValue('item', 'grossamt', i);
    if (isDetractionLine == 'T' || isDetractionLine == 'R')
      detractionAmount += Number(lineAmount);
  }

  return {
    exRate: exRate,
    amount: detractionAmount
  }
}

Transaction.prototype.getDecimalDetAccount = function () {
  return nlapiLookupField('subsidiary', this._record.getFieldValue('subsidiary'), 'custrecord_ns_pe_round_detrac');
}

Transaction.prototype.getDetractionPercent = function () {
  var percent = this._record.getFieldValue('custbody_ns_perce_detrac');
  percent = percent ? parseFloat(percent) : 0;
  return percent;
}

function customizeGlImpact(transactionRecord, standardLines, customLines, book) {

  try {

    Log.debug('GlImpact.Debug', "-- Start Process --");

    if (transactionRecord.getRecordType() != 'vendorbill')
      return;

    var transaction = new Transaction(transactionRecord);

    if (!transaction.isDetractionFeatureEnabled()) {
      Log.debug('GlImpact.Debug', 'The Detraction Feature is disabled')
      return
    }

    if (transaction.isCurrencyPeruvian()) {
      Log.debug('GlImpact.Debug', 'The Transaction is PEN');
      return;
    }

    if (!transaction.isTheCompanyCurrencyPeruvian()) {
      Log.debug('GlImpact.Debug', 'The Company related of the Transaction is PEN');
      return;
    }

    if (!transaction.getDetractionPercent()) {
      Log.debug('GlImpact.Debug', 'The Detraction Percent is equal to 0');
      return;
    }

    var detractionAmountContext = transaction.getDetractionAmount();

    Log.debug('GlImpact.Debug (Detraction Context)', JSON.stringify(detractionAmountContext));

    var detractionAmount = Math.round(detractionAmountContext.exRate * detractionAmountContext.amount * 100) / 100;
    detractionAmount = Math.abs(detractionAmount);

    var detractionDecimalAmount = Math.round(detractionAmount) - detractionAmount;
    detractionDecimalAmount = Math.round(detractionDecimalAmount * 100) / 100;

    Log.debug('GlImpact.Debug (Detraction Amount)', detractionAmount);
    Log.debug('GlImpact.Debug (Detraction Decimal Amount)', detractionDecimalAmount);

    var decimalAcc = transaction.getDecimalDetAccount();
    var detractionAcc = DetractionModule.getPurchaseAccount();

    Log.debug('GlImpact.Debug (Decimal Acc - Det Acc)', decimalAcc + " - " + detractionAcc);

    if (detractionDecimalAmount == 0) {
      Log.debug('GlImpact.Debug', 'The detraction decimal is 0');
      return
    }

    var detractionLine = customLines.addNewLine();
    detractionLine.setAccountId(Number(detractionAcc));
    detractionLine.setMemo('Decimal Detraction');

    var decimalLine = customLines.addNewLine();
    decimalLine.setAccountId(Number(decimalAcc));
    decimalLine.setMemo('Decimal Detraction');

    if (detractionDecimalAmount > 0) {
      detractionLine.setCreditAmount(Math.abs(detractionDecimalAmount));
      decimalLine.setDebitAmount(Math.abs(detractionDecimalAmount));
    } else {
      decimalLine.setCreditAmount(Math.abs(detractionDecimalAmount));
      detractionLine.setDebitAmount(Math.abs(detractionDecimalAmount));
    }

    Log.debug('GlImpact.Debug', '-- End Process --');

  } catch (err) {
    Log.error('PLugin.Error', err);
  }

}
