/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */

define(['N', './NF_Library_preprintedManager'],
  function (N, preprintedManager) {

    const { runtime, record, log, search, redirect } = N;

    const { serverWidget, message } = N.ui;

    const { correctFunctions } = preprintedManager;

    const LANGUAGE = {
      'en': 1,
      'es': 2
    }

    const DAO_SUITELET = [
      ['title', 'NF - Update Correlative', 'NF - Actualizar Correlativo'],
      ['details', 'The preprinted number has already been by another transaction. Please change the number',
        'El numero correlativo que usa la transacción ya fue utilizado, por favor cambielo por otro'],
      ['beforevalue', 'Current Value', 'Valor Actual'],
      ['overwrite', 'Overwrite', 'Sobreescribir'],
      ['aftervalue', 'New Value', 'Nuevo Número'],
      ['transaction', 'Transaction', 'Transacción'],
      ['serie', 'Serie', 'Serie'],
      ['transactiontype', 'Type', 'Tipo'],
      ['update', 'Update', 'Actualizar']
    ]

    class Dao {

      constructor() {

        let language = runtime.getCurrentUser().getPreference('language').substring(0, 2);
        this.language = language;

        let fields = {};

        DAO_SUITELET.forEach(node => {

          let key = node[0];

          let ln = LANGUAGE[language] ? LANGUAGE[language] : 1;

          fields[key] = node[ln];

        });

        this.fields = fields;

      }

      get(key) {
        return this.fields[key] ? this.fields[key] : '-';
      }
    }

    function onRequest(context) {

      let dao = new Dao();

      if (context.request.method == 'GET') {

        let { transaction, transactionType, error } = context.request.parameters;

        if (!transaction || !transactionType) {
          context.response.write('Transaction is Undefined');
        }

        let batchId = preprintedManager.getLastSerieBatch(transaction);

        let transactionInformation = correctFunctions.getCurrentSerieAndNumber(transaction);

        let currentBatchInformation = correctFunctions.getBatchInformation(batchId);

        let correctBatchNumber = correctFunctions.getCorrectBatchNumber(
          currentBatchInformation.serie,
          currentBatchInformation.id,
          currentBatchInformation.base
        );

        let form = serverWidget.createForm(dao.get('title'));

        form.addSubmitButton({
          label: dao.get('update')
        })

        let group = form.addFieldGroup({
          id: 'custpage_group',
          label: 'Column',
        })
        group.isBorderHidden = true;
        group.isSingleColumn = true;

        let batchField = form.addField({
          type: 'text',
          id: 'custpage_batch',
          label: ' ',
        })
        batchField.updateDisplayType({ displayType: 'HIDDEN' });

        batchField.defaultValue = batchId;

        let transactioTypeField = form.addField({
          type: 'text',
          id: 'custpage_transactiontype',
          label: dao.get('transactiontype'),
          container: 'custpage_group'
        })
        transactioTypeField.updateDisplayType({ displayType: 'INLINE' });

        transactioTypeField.defaultValue = transactionType;

        let transactionField = form.addField({
          type: 'select',
          id: 'custpage_transaction',
          source: 'transaction',
          label: dao.get('transaction'),
          container: 'custpage_group'
        })
        transactionField.updateDisplayType({ displayType: 'INLINE' });

        transactionField.defaultValue = transaction;

        let serieField = form.addField({
          type: 'select',
          id: 'custpage_serie',
          label: dao.get('serie'),
          container: 'custpage_group',
          source: 'customrecord_ns_serie_cxc'
        })
        serieField.updateDisplayType({ displayType: 'INLINE' })

        serieField.defaultValue = transactionInformation.serie;

        form.addPageInitMessage({
          type: message.Type.INFORMATION,
          message: dao.get('details'),
          duration: 40000
        });

        let beforeValueField = form.addField({
          type: 'text',
          id: 'custpage_beforevalue',
          label: dao.get('beforevalue'),
          container: 'custpage_group'
        });

        beforeValueField.updateDisplayType({ displayType: 'INLINE' })

        beforeValueField.defaultValue = transactionInformation.number;

        form.addField({
          type: 'checkbox',
          id: 'custpage_overwrite',
          label: dao.get('overwrite'),
          container: 'custpage_group'
        });

        let afterValueField = form.addField({
          type: 'text',
          id: 'custpage_aftervalue',
          label: dao.get('aftervalue'),
          container: 'custpage_group'
        });

        afterValueField.updateDisplayType({ displayType: 'DISABLED' });

        afterValueField.defaultValue = correctBatchNumber;

        form.clientScriptModulePath = './NF_Client_preprintedCorrect.js';

        context.response.writePage(form);

      } else {

        let transaction = context.request.parameters["custpage_transaction"];
        let type = context.request.parameters["custpage_transactiontype"];

        let number = context.request.parameters["custpage_aftervalue"];
        let overwrite = context.request.parameters['custpage_overwrite'];
        let batch = context.request.parameters["custpage_batch"];

        overwrite = overwrite == 'T' || overwrite == true ? true : false;

        correctFunctions.updateNumber(batch, number, overwrite);

        redirect.toRecord({
          id: transaction,
          type: type,
          isEditMode: false
        });

      }

    }

    return {
      onRequest: onRequest
    };
  });
