/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

/*
  10/09/2022 (Richard Galvez)
  -< Add the "CheckReport" Action, it check if a report has its enabled flow.
  29/01/2022 (Richard Galvez)
  -< Show always the validate entity button
*/

define([
  'N',
  './lib/ui/NS_Library_DAO'
],

  function (
    N,
    DAO
  ) {

    var runtime = N.runtime;
    var log = N.log;
    var search = N.search;

    function isSuiteTaxAccount() {
      return runtime.isFeatureInEffect('tax_overhauling')
    }

    function isEnabledFeature(input) {

      if (!input.subsidiary)
        return false;

      var searchFeatures = search.create({
        type: "customrecord_ns_features",
        filters: [
          ['isinactive', 'is', 'F'],
          'AND',
          ['internalid', 'is', 1],
          'AND',
          ['custrecord_ns_feature_subsidiary', 'anyof'].concat(input.subsidiary)
        ],
        columns: ['internalid']
      });
      searchFeatures = searchFeatures.run().getRange(0, 1);
      return searchFeatures.length > 0;
    }

    function manageForm(scriptContext) {
      try {

        //If the execution context is different to User Interface, the process finish.
        if (runtime.executionContext != 'USERINTERFACE')
          return;

        log.debug('Validate.Entity', '---- Start Process -----')

        var daoContext = DAO.open();

        var subsidiary = scriptContext.newRecord.getValue('subsidiary');

        log.debug('Validate.Entity', 'Subsidiary :' + subsidiary);


        //Check if the subsidary have enable the feature
        // if (!isEnabledFeature({ subsidiary: subsidiary }))
        //   return;

        log.debug('Validate.Entity', 'Feature Enabled');


        //if the context type is view or delet, the process finish. 
        if (scriptContext.type == 'view' || scriptContext.type == 'delete')
          return;

        log.debug('Validate.Entity', 'Edition Mode :' + scriptContext.type);

        //Import Script Client, It's depend what record it is
        if (['vendor', 'customer','lead', 'prospect'].indexOf(scriptContext.newRecord.type) > -1) {
          scriptContext.form.clientScriptModulePath = '../NS_Client_Validacion_RUC';
        } else {
          scriptContext.form.clientScriptModulePath = '../NS_Client_Employee';
        }

        log.debug('Validate.Entity', 'Import Client Script');

        //Add validation Button
        scriptContext.form.addButton({
          id: 'custpage_nf_button_validate_entity',
          label: daoContext.get('nf_button_validate_entity'),
          functionName: 'executeValidationEntity()'
        });

        log.debug('Validate.Entity', 'Add Button');

        //If is not suiteTax account, Finish the operation
        if (!isSuiteTaxAccount())
          return;

        log.debug('Validate.Entity', 'SuiteTax Enabled');

        //If the record is employee, Finish the operation
        if (scriptContext.newRecord.type == 'employee')
          return;

        var form = scriptContext.form;

        var defaultTaxNumberField = form.getField('defaulttaxreg');

        var taxNumberId = scriptContext.newRecord.getValue('defaulttaxreg');

        var customTaxNumberField = form.addField({
          type: 'text',
          id: 'custpage_nf_taxnumber',
          label: "NS " + defaultTaxNumberField.label
        });
        customTaxNumberField.mandatory = defaultTaxNumberField.mandatory;

        form.insertField({
          field: customTaxNumberField,
          nextfield: 'defaulttaxreg'
        });

        var totalTaxNumberLines = scriptContext.newRecord.getLineCount('taxregistration');

        for (var i = 0; i < totalTaxNumberLines; i++) {

          var currentTaxNumberId = scriptContext.newRecord.getSublistValue('taxregistration', 'id', i);

          if (currentTaxNumberId == taxNumberId) {
            var taxNumber = scriptContext.newRecord.getSublistValue('taxregistration', 'taxregistrationnumber', i);
            customTaxNumberField.defaultValue = taxNumber;
            break;
          }

        }
        log.debug('Validate.Entity', 'SuiteTax WorkFlow Only Vendor and Customer Loaded');

        log.debug('Validate.Entity', '---- End Process ----');

      } catch (err) {
        log.error('Entity.Uret.Error', err);
      }
    }


    return {
      manageForm: manageForm,
    }

  });
