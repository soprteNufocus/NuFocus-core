/**
 * @NApiVersion 2.1
 */
define([
  'N',
  './Lib/NF_Library_AutomaticSetManager.Class',
  '../NF - Update PrePrinted/NF_Library_preprintedManager'
],

  (
    N,
    AutomaticSetManager,
    preprintedManager,
  ) => {

    const { file, record, search, log, error, runtime } = N;

    class TransactionManager {

      constructor() {
        this.data = JSON.parse(file.load('./transactions.json').getContents());
      }

      getNumberByRecord(type) {

        let result = this.data.filter(node => {
          return node.type == type;
        });
        if (result.length) {
          return result[0].id;
        } else {
          throw error.create({
            name: 'transactionTypeIsNotMapped',
            message: `The "${type}" is not configured in the transactions.json, please update the file.`,
            notifyOff: false
          })
        }
      }
    }


    function isFeatureEnabled(recordContext) {

      let subsidiary = recordContext.getValue('subsidiary');

      let featureSearch = search.create({
        type: 'customrecord_ns_features',
        filters: [
          ['internalid', 'anyof', 16],
          'AND',
          ['custrecord_ns_feature_subsidiary', 'anyof', subsidiary]
        ]
      }).run().getRange(0, 1);

      return featureSearch.length > 0;

    }

    function updatePreprintedNumber(transaction) {

      let serie = transaction.getValue('custbody_ns_series_cxc');

      let serieLocation = transaction.getValue('custbody_ns_serie_cxc_location');

      let preprintedNumber = transaction.getValue('custbody_ns_num_correlativo')

      log.debug('Preprinted By Serie', serie);

      if (!preprintedNumber && (serie || serieLocation)) {
        preprintedManager.executeServerPrePrinted(transaction);
        log.debug('Udpate PrePrinted', 'Done')

      }

    }

    function udpateCashOrCredit(transaction) {

      let term = transaction.getValue('terms');
      if (term) {

        log.debug('Term Selected', term);

        search.create({
          type: 'term',
          columns: ['daysuntilnetdue'],
          filters: [
            ['internalid', 'anyof', term]
          ]
        }).run().each(node => {

          let days = node.getValue(node.columns[0]);
          days = days ? Number(days) : 0;

          if (days > 0) {
            transaction.setValue('custbody_ns_ei_forma_pago', 2);
          } else {
            transaction.setValue('custbody_ns_ei_forma_pago', 1);

          }
          return false;
        })
      }
    }

    function setBasicForm(form, transaction, method) {
      try {
        if (method != 'create') return;

        if (!isFeatureEnabled(transaction)) {
          log.debug('Automatic Set Disabled', 'The "Modulo de Seteo Automatico" feature is disabled for the following subsidiary :'
            + transaction.getText('subsidiary'));
          return;
        }

        let transactionManager = new TransactionManager();

        let id = transaction.id;

        let _location = transaction.getValue('location');
        let _class = transaction.getValue('class');
        let _department = transaction.getValue('department');
        let _subsidiary = transaction.getValue('subsidiary');
        let _entityType = null;

        let to = transaction.type;

        log.debug('Transaction Details', `Transaction Type : ${to} | ID : ${id}`);

        let fromTransaction = transaction.getValue('createdfrom');

        let entity = transaction.getValue('entity');

        let from = null;

        if (entity) {
          _entityType = search.lookupFields({
            type: 'entity',
            id: entity,
            columns: ["custentity_ns_doc_type_iden"]
          });
          if (_entityType.custentity_ns_doc_type_iden.length > 0) {
            _entityType = _entityType.custentity_ns_doc_type_iden[0].value;
          } else {
            _entityType = null;
          }
        }

        if (fromTransaction) {
          from = search.lookupFields({
            type: 'transaction',
            id: fromTransaction,
            columns: ["recordtype", 'class', 'department', 'location']
          });
          _location = from.location.length ? from.location[0].value : null;
          _class = from.class.length ? from.class[0].value : null;
          _department = from.department.length ? from.department[0].value : null;
          from = from.recordtype;
        }

        log.debug('Input Parameters',
          `Subsi : ${_subsidiary}| Location : ${_location} | Class : ${_class} | Dept : ${_department} | EnpType : ${_entityType}`)

        log.debug('Transactions', `From : ${from} | To : ${to}`);

        to = transactionManager.getNumberByRecord(to);

        if (from)
          from = transactionManager.getNumberByRecord(from);

        log.debug('Transactions Ids', `From : ${from} | To : ${to}`);


        let executionContext = runtime.executionContext;

        let automaticSetManager = new AutomaticSetManager({
          from: from,
          to: to,
          location: _location,
          department: _department,
          class_: _class,
          subsidiary: _subsidiary,
          documentType: _entityType,
          executionContext: executionContext
        });

        automaticSetManager.getConfiguration();

        let newTransaction = record.create({ type: transaction.type });

        let fields = newTransaction.getFields()

        fields.forEach(node => {
          if (form.getField(node)) {
            form.getField(node).isMandatory = false;
          }
        })
      } catch (err) {
        log.error(err.name, err.message);

      }

    }

    function updatePackageInformation(transaction) {

      if (transaction.type != 'itemfulfillment') return

      let isDynamic = transaction.isDynamic;

      let packageCount = transaction.getLineCount('package');

      let totalWeight = 0;

      if (isDynamic == true || isDynamic == 'T') {

        for (var i = 0; i < packageCount; i++) {
          transaction.selectLine({ sublistId: 'package', line: i });
          let currentWeight = Number(transaction.getCurrentSublistValue('package', 'packageweight'));
          totalWeight += currentWeight;

        }
      } else {
        for (var i = 0; i < packageCount; i++) {
          let currentWeight = Number(transaction.getSublistValue('package', 'packageweight', i));
          totalWeight += currentWeight;
        }
      }

      transaction.setValue('custbody_ns_peso_total', totalWeight > 1 ? totalWeight : 1);
      transaction.setValue('custbody_ns_total_paq', packageCount < 1 ? 1 : packageCount);
      log.debug('Only Item fullfilment', ' Fill Peso Total And Total Paq')

    }


    function execute_Before(transaction, method) {
      try {
        //if (method != 'create') return;

        if (!isFeatureEnabled(transaction)) {
          log.debug('Automatic Set Disabled', 'The "Modulo de Seteo Automatico" feature is disabled for the following subsidiary :'
            + transaction.getText('subsidiary'));
          return;
        }

        if (transaction.type == 'itemfulfillment') {
          updatePackageInformation(transaction);

          if (method == 'create') {

            let TrasladoFecha = transaction.getValue('custbody_ns_fech_traslado');
            if (TrasladoFecha == null || TrasladoFecha == ''){
              transaction.setValue('custbody_ns_fech_traslado', new Date());
            }
            

            let from = transaction.getValue('createdfrom');
            if (from) {
              let location = search.lookupFields({
                type: 'transaction',
                id: from,
                columns: 'location'
              });
              if (location && location.location.length > 0) {
                transaction.setValue('custbody_ns_pe_ubi_origen', location.location[0].value);
              }
            }

          }

        }

        if (method != 'create') return;

        if (!isFeatureEnabled(transaction)) {
          log.debug('Automatic Set Disabled', 'The "Modulo de Seteo Automatico" feature is disabled for the following subsidiary :'
            + transaction.getText('subsidiary'));
          return;
        }

        log.debug('-- Start Automatic Set --', '----------------------------------');

        let transactionManager = new TransactionManager();

        let id = transaction.id;

        let _location = transaction.getValue('location');
        let _class = transaction.getValue('class');
        let _department = transaction.getValue('department');
        let _subsidiary = transaction.getValue('subsidiary');
        let _entityType = null;

        let to = transaction.type;

        log.debug('Transaction Details', `Transaction Type : ${to} | ID : ${id}`);

        let fromTransaction = transaction.getValue('createdfrom');

        let entity = transaction.getValue('entity');

        let from = null;

        if (entity) {
          _entityType = search.lookupFields({
            type: 'entity',
            id: entity,
            columns: ["custentity_ns_doc_type_iden"]
          });
          if (_entityType.custentity_ns_doc_type_iden.length > 0) {
            _entityType = _entityType.custentity_ns_doc_type_iden[0].value;
          } else {
            _entityType = null;
          }
        }

        if (fromTransaction) {
          from = search.lookupFields({
            type: 'transaction',
            id: fromTransaction,
            columns: ["recordtype", 'class', 'department', 'location']
          });

          _location = from.location.length ? from.location[0].value : null;
          _class = from.class.length ? from.class[0].value : null;
          _department = from.department.length ? from.department[0].value : null;
          from = from.recordtype;

        }

        log.debug('Input Parameters',
          `Subsi : ${_subsidiary}| Location : ${_location} | Class : ${_class} | Dept : ${_department} | EnpType : ${_entityType}`)

        log.debug('Transactions', `From : ${from} | To : ${to}`);

        to = transactionManager.getNumberByRecord(to);

        if (from)
          from = transactionManager.getNumberByRecord(from);

        log.debug('Transactions Ids', `From : ${from} | To : ${to}`);


        let executionContext = runtime.executionContext;

        let automaticSetManager = new AutomaticSetManager({
          from: from,
          to: to,
          location: _location,
          department: _department,
          class_: _class,
          subsidiary: _subsidiary,
          documentType: _entityType,
          executionContext: executionContext
        });

        let defaultValues = automaticSetManager.getConfiguration();

        log.debug('Array Fields', defaultValues);

        let isAllEmpties = true;

        let bloqueFields = ['entity', 'department', 'class', 'location', 'customform'];


        defaultValues.forEach(node => {
          let { field, value } = node;
          if (bloqueFields.indexOf(field) < 0) {
            log.debug(field, value);
            transaction.setValue(field, value);
          }
        });
        log.debug('Check All Fields', 'The fields has been fill.')


        if (transaction.type == 'invoice') {
          udpateCashOrCredit(transaction);
          log.debug('Update Invoice', 'Fill NS EI Format de Pago Field');
        }

        // updatePreprintedNumber(transaction);

      } catch (err) {
        log.error(err.name, err);
      }
      log.debug('-- End Automatic Set --', '----------------------------------');

    }

    function execute_After(transaction, method) {
      try {

        if (method != 'create') return;

        transaction = record.load({ type: transaction.type, id: transaction.id });

        if (!isFeatureEnabled(transaction)) {
          log.debug('Automatic Set Disabled', 'The "Modulo de Seteo Automatico" feature is disabled for the following subsidiary :'
            + transaction.getText('subsidiary'));
          return;
        }

        log.debug('Execution Context', runtime.executionContext);

        log.debug('-- Start Automatic Set --', '----------------------------------');

        let transactionManager = new TransactionManager();

        let id = transaction.id;

        let _location = transaction.getValue('location');
        let _class = transaction.getValue('class');
        let _department = transaction.getValue('department');
        let _subsidiary = transaction.getValue('subsidiary');
        let _entityType = null;

        let to = transaction.type;

        log.debug('Transaction Details', `Transaction Type : ${to} | ID : ${id}`);

        let from = search.lookupFields({
          type: 'transaction',
          id: id,
          columns: ["createdfrom", "entity"]

        });

        if (from.entity.length > 0) {
          _entityType = search.lookupFields({
            type: 'entity',
            id: from.entity[0].value,
            columns: ["custentity_ns_doc_type_iden"]
          });
          if (_entityType.custentity_ns_doc_type_iden.length > 0) {
            _entityType = _entityType.custentity_ns_doc_type_iden[0].value;
          } else {
            _entityType = null;
          }
        }

        log.debug('Input Parameters',
          `Subsi : ${_subsidiary}| Location : ${_location} | Class : ${_class} | Dept : ${_department} | EnpType : ${_entityType}`)

        if (from.createdfrom.length > 0) {
          from = from.createdfrom[0].value;
        } else {
          from = null;
        }

        if (from) {
          from = search.lookupFields({
            type: 'transaction',
            id: from,
            columns: ["recordtype"]
          });
          from = from.recordtype;
        }

        log.debug('Transactions', `From : ${from} | To : ${to}`);

        to = transactionManager.getNumberByRecord(to);
        from = transactionManager.getNumberByRecord(from);

        log.debug('Transactions Ids', `From : ${from} | To : ${to}`);


        let executionContext = runtime.executionContext;

        let automaticSetManager = new AutomaticSetManager({
          from: from,
          to: to,
          location: _location,
          department: _department,
          class: _class,
          subsidiary: _subsidiary,
          documentType: _entityType,
          executionContext: executionContext
        });

        let defaultValues = automaticSetManager.getConfiguration();

        log.debug('Array Fields', defaultValues);

        let isAllEmpties = true;

        for (var i = 0; i < defaultValues.length; i++) {


          if (defaultValues[i].field == 'class') {
            throw error.create({ name: 'invalidField.error', message: 'The field must not be class' })
          }

          if (defaultValues[i].field == 'department') {
            throw error.create({ name: 'invalidField.error', message: 'The field must not be department' })
          }

          if (defaultValues[i].field == 'location') {
            throw error.create({ name: 'invalidField.error', message: 'The field must not be location' })
          }

          let value = transaction.getValue(defaultValues[i].field);
          if (value) {
            isAllEmpties = false; break;
          }

        }

        if (isAllEmpties) {
          defaultValues.forEach(node => {
            let { field, value } = node;
            transaction.setValue(field, value);
          });
          log.debug('Check All Fields', 'The fields has been fill.')

        } else {
          log.debug('Check All Fields', 'The Process was not completed, One or the all fields is not empty.')
        }

        if (transaction.type == 'invoice') {
          udpateCashOrCredit(transaction);
          log.debug('Update Invoice', 'Fill NS EI Format de Pago Field');
        }

        if (transaction.type == 'itemfulfillment') {
          updatePackageInformation(transaction);
        }

        // updatePreprintedNumber(transaction);

        transaction.save({ ignoreMandatoryFields: true, disableTriggers: true })


      } catch (err) {
        log.error(err.name, err.message);
      }
      log.debug('-- End Automatic Set --', '----------------------------------');

    }


    return {
      execute_After,
      execute_Before,
      setBasicForm
    }

  });
