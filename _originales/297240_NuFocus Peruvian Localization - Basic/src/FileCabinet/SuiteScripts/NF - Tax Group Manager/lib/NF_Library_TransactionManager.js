/**
 * @NApiVersion 2.1
 */
define([
  'N',
],

  function (
    N,
  ) {


    const { log, record, search } = N;

    const Transaction = {

      'opportunity': 'sales',
      'estimate': 'sales',
      'salesorder': 'sales',
      'invoice': 'sales',
      'creditmemo': 'sales',
      'returnauthorization': 'sales',
      'purchaseorder': 'purchase',
      'vendorbill': 'purchase',
      'vendorcredit': 'purchase',
      'vendorreturnauthorization': 'purchase',
      'purchaserequisition': 'purchase'

    }

    function get(type) {

      return Transaction[type];
    }

    return {
      get
    }

  });
