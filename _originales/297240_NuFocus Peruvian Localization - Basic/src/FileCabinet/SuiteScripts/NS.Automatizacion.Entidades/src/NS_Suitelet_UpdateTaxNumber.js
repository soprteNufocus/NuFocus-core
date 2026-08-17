/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope Public
 */


define([
  '../lib/ui/NS_Library_Widget',
  '../lib/ui/NS_Library_DAO',
  '../lib/wrap/NS_Library_LogRequest',
  'N'
],

  function (
    Widget,
    DAO,
    LogRequestManager,
    N
  ) {

    const search = N.search;
    const runtime = N.runtime;
    const url = N.url;
    const log = N.log;

    function getSubsidiaries() {

      let resultSet = [];

      search.create({
        type: 'subsidiary',
        columns: ['internalid', 'name'],
        filters: [
          ['country', 'anyof', 'PE'],
          'AND',
          ['isinactive', 'is', 'F']
        ]
      }).run().each((node) => {
        resultSet.push({
          id: node.id,
          text: node.getValue('name')
        });
        return true;
      });
      return resultSet;
    }

    function getDocumentTypes() {
      let resultSet = [];
      search.create({
        type: 'customrecord_ns_doc_type_iden',
        columns: ['name'],
        filters: [
          ['internalid', 'anyof', 2, 4]
        ]
      }).run().each((node) => {
        resultSet.push({
          id: node.id,
          text: node.getValue('name')
        });
        return true;
      });
      return resultSet;

    }

    function getEntities() {

      let resultSet = [];
      resultSet.push({ id: 'employee', text: 'employee' });
      resultSet.push({ id: 'vendor', text: 'vendor' });
      resultSet.push({ id: 'customer', text: 'customer' });
      return resultSet;
    }


    function onRequest(scriptContext) {


      let daoContext = DAO.open();

      Widget.init(daoContext);

      let form = Widget.createForm('nf_suitelet_title_taxnumber', 'basic');

      form.printPage().clientScriptModulePath = './NS_Client_UpdateTaxNumber';

      if (scriptContext.request.method == 'GET') {

        let criteriaGroup = form.addGroup('nf_suitelet_group_criteria');

        criteriaGroup.addField('nf_suitelet_field_subsidiary', 'select').setMandatory(true).setLayout('newColumn')
          .setOptions({ lines: getSubsidiaries() });

        criteriaGroup.addField('nf_suitelet_field_entity', 'select').setMandatory(true).setLayout('newColumn')
          .setOptions({ lines: getEntities() });

        criteriaGroup.addField('nf_suitelet_field_doctype', 'select').setMandatory(true).setLayout('newColumn')
          .setOptions({ lines: getDocumentTypes() });

        form.addSubmitButton('nf_suitelet_button_submit');

        let logTable = form.addTable('nf_suitelet_table_log', 'STATICLIST');

        logTable.addColumn('nf_suitelet_col_number', 'integer');

        logTable.addColumn('nf_suitelet_col_entity', 'text');

        logTable.addColumn('nf_suitelet_col_subsidiary', 'select', 'subsidiary').setDisplay('onlyRead');

        logTable.addColumn('nf_suitelet_col_doctype', 'text');

        logTable.addColumn('nf_suitelet_col_user', 'select', 'employee').setDisplay('onlyRead');

        logTable.addColumn('nf_suitelet_col_startdate', 'text');

        logTable.addColumn('nf_suitelet_col_enddate', 'text');

        logTable.addColumn('nf_suitelet_col_summary', 'text');

        logTable.addColumn('nf_suitelet_col_status', 'text');

        logTable.addColumn('nf_suitelet_col_download', 'text');

        logTable.generateRefreshButton();

        var logRequestList = LogRequestManager.getList();

        logRequestList.forEach(function (current) {

          let formatStatus = {
            'pending': 'Pending',
            'inprogress': '<span style="color:red">In Progress...</span>',
            'complete': 'Complete',
            'failed': 'Failed'
          }

          let row = [];
          row.push(current.id.value);
          row.push(current.entity.value);
          row.push(current.subsidiary.value);
          row.push(current.legaldocument.text);
          row.push(current.user.value);
          row.push(current.startdate.value);
          row.push(current.enddate.value);

          if (current.status.value == 'pending' || current.status.value == 'failed') {
            row.push('');
          }
          if (current.status.value == 'inprogress') {
            row.push('');
          }
          if (current.status.value == 'complete') {
            row.push(current.correct.value + ' of ' + current.quantity.value + " entities.");
          }
          row.push(formatStatus[current.status.value]);
       
          if (current.file.value) {
            row.push('<a href="/core/media/previewmedia.nl?id=' + current.file.value + '">Download</a>')
          } else {
            row.push("-");
          }

          logTable.addRow(row);
        })

      } else {

        let parameters = scriptContext.request.parameters;

        let subsidiary = parameters["nf_suitelet_field_subsidiary"];
        let entity = parameters["nf_suitelet_field_entity"];
        let docType = parameters["nf_suitelet_field_doctype"];
        let user = runtime.getCurrentUser().id;

        LogRequestManager.executeRequest(user, entity, subsidiary, docType);

        let suiteletPath = url.resolveScript({
          deploymentId: runtime.getCurrentScript().deploymentId,
          scriptId: runtime.getCurrentScript().id
        });

        form.addButton('nf_suitelet_button_back', 'back("' + suiteletPath + '")');

        let messageField = form.addField('nf_suitelet_field_html', 'inlinehtml');

        let message = `<p style="font-size:14px">${daoContext.get('message_confirm_validation_2')}</p>`

        messageField.setValue(message);

      }

      scriptContext.response.writePage(form.printPage());

    }

    return {
      onRequest
    };

  });
