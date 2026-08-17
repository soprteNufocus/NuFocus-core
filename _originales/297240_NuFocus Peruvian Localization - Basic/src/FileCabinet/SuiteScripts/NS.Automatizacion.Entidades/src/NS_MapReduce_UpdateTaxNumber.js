/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 * @NModuleScope Public
 */
define([
  '../lib/wrap/NS_Library_LogRequest',
  '../lib/wrap/NS_Library_LegalDocument',
  '../api/NS_Library_Main.Api.js',
  '../lib/ui/NS_Library_DAO',
  'N'
],

  function (
    LogRequestManager,
    Document,
    MigoAPI,
    DAO,
    N
  ) {

    const log = N.log;
    const search = N.search;
    const error = N.error;
    const record = N.record;
    const runtime = N.runtime;

    /**
     * Check if the account has the SuiteTax feature enabled. 
     * 
     * @return {boolean} Return a two values (true or false)
     * 
     * @since 2022.12.6
     */
    function isSuiteTaxAccount() {
      return runtime.isFeatureInEffect('tax_overhauling')
    }

    /**
     * Get a collection of entities related to input data as a filters.
     * 
     * @param {Object} input Entity Record type
     * @param {number} input.subsidiary Subsidiary Id
     * @param {number} input.legaldocument Legal document number id
     * @param {string} input.entity record type
     * 
     * @return {array} 
     * @since 2022.12.6
     */
    function getEntities(input) {

      if (!input.subsidiary || !input.entity) {
        throw error.create({
          name: 'INPUT_UNDEFINED',
          message: 'Enter the Subsidiary and Entity filter.'
        });
      }

      let searchContext = {
        type: input.entity,
        columns: ['internalid', 'custentity_ns_doc_type_iden'],
        filters: [
          ['msesubsidiary.internalid', 'anyof', input.subsidiary]
        ]
      };

      if (input.legaldocument) {
        searchContext.filters.push("AND");
        searchContext.filters.push(["custentity_ns_doc_type_iden", 'anyof', input.legaldocument]);
      } else {
        searchContext.filters.push("AND");
        searchContext.filters.push(["custentity_ns_doc_type_iden", 'anyof', 2, 4]);
      }

      if (input.entity == 'employee') {
        searchContext.columns.push('socialsecuritynumber');

        searchContext.filters.push('AND');
        searchContext.filters.push(["socialsecuritynumber", 'isnotempty', '']);
      } else {
        if (isSuiteTaxAccount()) {
          searchContext.columns.push('defaulttaxreg');
          searchContext.filters.push('AND');
          searchContext.filters.push(["defaulttaxregtext", 'isnotempty', '']);
        }
        else {
          searchContext.columns.push('vatregnumber');
          searchContext.filters.push('AND');
          searchContext.filters.push(["vatregnumber", 'isnotempty', '']);
        }
      }

      let resultSet = [];

      let searchResult = search.create(searchContext);

      let myPagedData = searchResult.runPaged({ pageSize: 1000 });

      myPagedData.pageRanges.forEach((pageRange) => {

        var myPage = myPagedData.fetch({ index: pageRange.index });

        myPage.data.forEach((result) => {

          let columns = result.columns;
          resultSet.push({
            id: result.getValue(columns[0]),
            doc: result.getValue(columns[1]),
            number: result.getValue(columns[2]),
          });

        });
      });

      return resultSet.map((node) => {
        node.type = input.entity;
        node.subsidiary = input.subsidiary;
        return node;
      });
    }

    /**
     * Update the company name and add the address of a entity.
     * 
     * @param {string} type Entity Record type
     * @param {number} id Entity internal id
     * @param {string} number Tax number related to Entity
     * @param {number} docType Legal document type ID
     * 
     * @since 2022.12.6
     */
    function updatetEntity(type, id, number, docType) {

      let MigoServices = MigoAPI.open();

      if (docType == 'DNI') {

        let data = MigoServices.verDNI(number);

        if (data.success) {

          if (type == 'employee') {
            record.submitFields({
              type: type,
              id: id,
              values: {
                'firstname': data.nombres,
                'lastname': data.apellidos
              },
              options: {
                disableTriggers: true,
                ignoreMandatoryFields: true
              }
            });
          } else {
            record.submitFields({
              type: type,
              id: id,
              values: {
                'isperson': 'T',
                'firstname': data.nombres,
                'lastname': data.apellidos,
                'companyname': data.apellidos + ", " + data.nombres
              },
              options: {
                disableTriggers: true,
                ignoreMandatoryFields: true
              }
            });
          }
        } else {
          throw error.create({ name: 'MigoApi.Error', message: data.message })
        }
      }

      if (docType == 'RUC') {

        let data = MigoServices.verTodaInformacionRuc(number);

        if (data.success) {

          let entityRecord = record.load({ type: type, id: id, isDynamic: true });

          entityRecord.setValue('isperson', 'F', false);
          entityRecord.setValue('companyname', data.razonSocial);
          entityRecord.setValue('custentity_ns_agent_percepc', data.esAgentePercepcion);
          entityRecord.setValue('custentity_ns_agen_reten', data.esAgenteRetencion);
          entityRecord.setValue('custentity_ns_buen_contri', data.esBuenContribuyente);

          var totalAddressLines = entityRecord.getLineCount('addressbook');

          if (totalAddressLines == 0) {
            entityRecord.selectNewLine('addressbook');

            var addressRecord = entityRecord.getCurrentSublistSubrecord('addressbook', 'addressbookaddress')

            addressRecord.setValue('addr1', data.address.direccion ? data.address.direccion : '-');
            addressRecord.setValue('city', data.address.departamento);
            addressRecord.setValue('state', data.address.provincia);
            addressRecord.setValue('addr3', data.address.distrito);

            var addr2 = [];
            if (data.address.lote != '-') { addr2.push(data.address.lote) }
            if (data.address.manzana != '-') { addr2.push(data.address.manzana) }

            addressRecord.setValue('addr2', addr2.join(", "));

            if (data.address.ubigeo != '-')
              addressRecord.setValue('custrecord_ns_pe_ubigeodir', data.address.ubigeo);

            entityRecord.commitLine('addressbook');
            entityRecord.selectNewLine('addressbook');
          }

          entityRecord.save({
            disableTriggers: true,
            ignoreMandatoryFields: true
          })
        } else {
          throw error.create({ name: 'MigoApi.Error', message: data.message });
        }
      }

    }

    /**
     * Input Data for processing
     * @return Array,Object,Search,File
     * @since 2016.1
     */
    function getInputData() {

      try {
        let currentLogRequest = LogRequestManager.getCurrentRequest();

        let entityResult = [];

        if (currentLogRequest) {

          log.debug('Init Process', 'Launch Log Request (' + currentLogRequest + ')')

          let currentLogRequestContext = LogRequestManager.openRequest(currentLogRequest);

          log.debug('Input Parameters', currentLogRequestContext.getProperties());

          entityResult = getEntities(currentLogRequestContext.getProperties())

          currentLogRequestContext.startProcess(entityResult.length);

        } else {

          entityResult = getEntities(LogRequestManager.getMapReduceInputs())

          log.debug('Init Process', 'Through Input Parameters')

        }

        log.debug('Total Entities', '(' + entityResult.length + ') Entities')

        return entityResult;

      } catch (err) {
        log.error('inputData.error', err);
        return [];
      }
    }


    /**
     * If this entry point is used, the map function is invoked one time for each key/value.
     *
     * @param {Object} context
     * @param {boolean} context.isRestarted - Indicates whether the current invocation represents a restart
     * @param {number} context.executionNo - Version of the bundle being installed
     * @param {Iterator} context.errors - This param contains a "iterator().each(parameters)" function
     * @param {string} context.key - The key to be processed during the current invocation
     * @param {string} context.value - The value to be processed during the current invocation
     * @param {function} context.write - This data is passed to the reduce stage
     *
     * @since 2016.1
     */
    function map(context) {

      let value = context.value;

      value = typeof value == 'string' ? JSON.parse(value) : value;

      var response = { status: false };

      try {

        let taxField = isSuiteTaxAccount() ? 'defaulttaxreg' : 'vatregnumber';

        let daoContext = DAO.open();

        if (value.type == 'employee') {
          let employeeRecord = record.load({ type: 'employee', id: value.id });
          value.number = employeeRecord.getValue('socialsecuritynumber');
        }

        log.debug('Map Line', value);

        let document = new Document(value.doc, value.number);

        if (document.is('DNI')) {

          let dniValidation = document.validate('DNI');

          if (!dniValidation.status)
            throw error.create({ name: 'VALIDATION_DNI_ERROR', message: dniValidation.error });

          let theNumberIsExist = document.isExist({
            subsidiary: value.subsidiary,
            field: value.type == 'employee' ? 'socialsecuritynumber' : taxField,
            record: value.type,
            id: value.id
          });

          if (theNumberIsExist)
            throw error.create({ name: 'VALIDATION_DNI_ERROR', message: daoContext.get('message_error_validation_4') });

          updatetEntity(value.type, value.id, value.number, 'DNI');
          response.status = true;
        }

        if (document.is('RUC')) {

          let rucValidation = document.validate('RUC');

          if (!rucValidation.status)
            throw error.create({ name: 'VALIDATION_RUC_ERROR', message: rucValidation.error });

          let theNumberIsExist = document.isExist({
            subsidiary: value.subsidiary,
            field: value.type == 'employee' ? 'socialsecuritynumber' : taxField,
            record: value.type,
            id: value.id
          });

          if (theNumberIsExist)
            throw error.create({ name: 'VALIDATION_RUC_ERROR', message: daoContext.get('message_error_validation_4') });

          updatetEntity(value.type, value.id, value.number, 'RUC');
          response.status = true;
        }

        context.write({ key: value.id, value: response })

      } catch (err) {

        var id = value.id;
        var number = value.number;

        var lookUpSearch = search.lookupFields({
          type: 'entity',
          id: id,
          columns: ['entityid', 'custentity_ns_doc_type_iden']
        });
        var name = lookUpSearch.entityid;
        var document = lookUpSearch['custentity_ns_doc_type_iden'][0].text;

        response.error = err.name;
        response.details = err.message;
        response.id = id;
        response.number = number;
        response.name = name;
        response.document = document;

        context.write({ key: value.id, value: response })

        log.error(value.type + " : " + value.id, err)
      }

    }

    /**
     * If this entry point is used, the reduce function is invoked one time for
     * each key and list of values provided..
     *
     * @param {Object} context
     * @param {boolean} context.isRestarted - Indicates whether the current invocation of the represents a restart.
     * @param {number} context.concurrency - The maximum concurrency number when running the map/reduce script.
     * @param {Date} context.datecreated - The time and day when the script began running.
     * @param {number} context.seconds - The total number of seconds that elapsed during the processing of the script.
     * @param {number} context.usage - TThe total number of usage units consumed during the processing of the script.
     * @param {number} context.yields - The total number of yields that occurred during the processing of the script.
     * @param {Object} context.inputSummary - Object that contains data about the input stage.
     * @param {Object} context.mapSummary - Object that contains data about the map stage.
     * @param {Object} context.reduceSummary - Object that contains data about the reduce stage.
     * @param {Iterator} context.output - This param contains a "iterator().each(parameters)" function
     *
     * @since 2016.1
     */
    function summarize(context) {

      try {

        let totalResponse = 0;

        let errors = [];

        context.output.iterator().each((key, value) => {

          let row = typeof value == 'object' ? value : JSON.parse(value);
          if (row.status == false) {
            errors.push(row);
          } else {
            totalResponse++;
          }

          return true;
        });

        log.debug('End Process', '(' + totalResponse + ') Entities processed');


        let currentLogRequest = LogRequestManager.getCurrentRequest();

        if (currentLogRequest) {

          let currentLogRequestContext = LogRequestManager.openRequest(currentLogRequest);

          currentLogRequestContext.createFile(errors);

          if (totalResponse > 0) {
            currentLogRequestContext.endProcess(totalResponse);
          } else {
            currentLogRequestContext.failedProcess();
          }

        }

      }
      catch (err) {
        let currentLogRequest = LogRequestManager.getCurrentRequest();

        if (currentLogRequest) {

          let currentLogRequestContext = LogRequestManager.openRequest(currentLogRequest);

          currentLogRequestContext.failedProcess();
        }
        log.error('summarize.error', err);
      }
      let nextRequest = LogRequestManager.getNextRequest();

      if (nextRequest) {
        LogRequestManager.executeTaskScheduled(nextRequest);
      }

    }

    return {
      getInputData: getInputData,
      map: map,
      summarize: summarize
    };

  });
