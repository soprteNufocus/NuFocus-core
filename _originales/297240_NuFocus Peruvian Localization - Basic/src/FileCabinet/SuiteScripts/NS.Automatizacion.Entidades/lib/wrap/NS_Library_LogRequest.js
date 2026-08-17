/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */


define(['N'],

  function (N) {

    var search = N.search;
    var log = N.log;
    var record = N.log;
    var task = N.task;
    var runtime = N.runtime;
    var record = N.record;
    var file = N.file;

    var RECORD_LOG_REQUEST = {
      type: 'customrecord_nf_update_entity_log_req',
      fields: {
        'user': 'custrecord_nf_update_entity_log_user',
        'entity': 'custrecord_nf_update_entity_log_entity',
        'subsidiary': 'custrecord_nf_update_entity_log_subsi',
        'legaldocument': 'custrecord_nf_update_entity_log_legaldoc',
        'startdate': 'custrecord_nf_update_entity_log_start',
        'enddate': 'custrecord_nf_update_entity_log_end',
        'status': 'custrecord_nf_update_entity_log_status',
        'quantity': 'custrecord_nf_update_entity_log_quantity',
        'correct': 'custrecord_nf_update_entity_log_qua_co',
        'file': 'custrecord_nf_update_entity_log_file'
      }
    }

    var STATUS = {
      'PENDING': 'pending',
      'PROGRESS': 'inprogress',
      'COMPLETE': 'complete',
      'FAILED': 'failed'
    }

    var mapReduceConfig = {
      script: 'customscript_nf_mapupdate_upd_taxnumber',
      deployment: 'customdeploy_nf_mapupdate_upd_taxnumber',
      logRequest: 'custscript_nf_p_logrequest',
      subsidiary: 'custscript_nf_p_subsidiary',
      entity: 'custscript_nf_p_doctype',
      legaldocument: 'custscript_nf_p_entity'
    }


    function executeTaskScheduled(id) {

      try {
        var params = {};
        params[mapReduceConfig.logRequest] = id;

        task.create({
          taskType: task.TaskType.MAP_REDUCE,
          scriptId: mapReduceConfig.script,
          deploymentId: mapReduceConfig.deployment,
          params: params
        }).submit();

      } catch (err) {
        log.error('execute.Task', "The Map/reduce already is runnning");
      }
    }

    function createRequest(user, entity, subsidiary, legaldocument) {

      var logRecord = record.create({
        type: RECORD_LOG_REQUEST.type
      });

      logRecord.setValue(RECORD_LOG_REQUEST.fields.user, user);
      logRecord.setValue(RECORD_LOG_REQUEST.fields.entity, entity);
      logRecord.setValue(RECORD_LOG_REQUEST.fields.subsidiary, subsidiary);

      if (legaldocument)
        logRecord.setValue(RECORD_LOG_REQUEST.fields.legaldocument, legaldocument);

      logRecord.setValue(RECORD_LOG_REQUEST.fields.startdate, new Date());
      logRecord.setValue(RECORD_LOG_REQUEST.fields.status, STATUS.PENDING);

      return logRecord.save();
    }

    function executeRequest(user, entity, subsidiary, legaldocument) {

      executeTaskScheduled(createRequest(user, entity, subsidiary, legaldocument));
    }

    function getNextRequest() {

      var result = null;

      var searchContext = search.create({
        type: RECORD_LOG_REQUEST.type,
        columns: [{
          name: 'internalid',
          sort: 'ASC'
        }],
        filters: [
          [RECORD_LOG_REQUEST.fields.status, 'is', STATUS.PENDING]
        ]
      }).run().getRange(0, 1);

      if (searchContext && searchContext.length > 0) {
        result = searchContext[0].getValue('internalid');
      }
      return result;

    }

    function getCurrentRequest() {
      var logRequest = runtime.getCurrentScript().getParameter(mapReduceConfig.logRequest);
      return logRequest;;
    }

    function getMapReduceInputs() {
      var script = runtime.getCurrentScript();
      var result = {
        subsidiary: script.getParameter(mapReduceConfig.subsidiary),
        entity: script.getParameter(mapReduceConfig.entity),
        legaldocument: script.getParameter(mapReduceConfig.legaldocument)
      };
      return result;
    }

    function getList() {
      var columns = [{ name: 'internalid', label: 'id', sort: 'DESC' }];
      for (var x in RECORD_LOG_REQUEST.fields) {
        columns.push({ label: x, name: RECORD_LOG_REQUEST.fields[x] })
      }
      var resultSet = [];

      var searchContext = search.create({
        type: RECORD_LOG_REQUEST.type,
        columns: columns
      }).run().getRange(0, 100);

      for (var i = 0; i < searchContext.length; i++) {
        var current = searchContext[i];
        var row = {};
        for (var y = 0; y < current.columns.length; y++) {
          row[current.columns[y].label] = {
            value: current.getValue(current.columns[y]),
            text: current.getText(current.columns[y])
          }
        }
        resultSet.push(row);
      }
      return resultSet;
    }

    function openRequest(id) {
      return new LogRequest(id);
    }

    function LogRequest(id) {
      this.recordContext = record.load({ type: RECORD_LOG_REQUEST.type, id: id });
    }

    LogRequest.prototype.getProperties = function () {
      var result = {};
      for (var x in RECORD_LOG_REQUEST.fields) {
        result[x] = this.recordContext.getValue(RECORD_LOG_REQUEST.fields[x]);
      }
      return result;
    }

    LogRequest.prototype.startProcess = function (quantity) {

      this.recordContext.setValue(RECORD_LOG_REQUEST.fields.status, STATUS.PROGRESS);
      this.recordContext.setValue(RECORD_LOG_REQUEST.fields.quantity, quantity);

      this.recordContext = record.load({
        type: RECORD_LOG_REQUEST.type,
        id: this.recordContext.save()
      })
    }

    LogRequest.prototype.endProcess = function (quantity) {

      this.recordContext.setValue(RECORD_LOG_REQUEST.fields.status, STATUS.COMPLETE);
      this.recordContext.setValue(RECORD_LOG_REQUEST.fields.correct, quantity);
      this.recordContext.setValue(RECORD_LOG_REQUEST.fields.enddate, new Date());

      this.recordContext = record.load({
        type: RECORD_LOG_REQUEST.type,
        id: this.recordContext.save()
      })
    }

    LogRequest.prototype.failedProcess = function () {

      this.recordContext.setValue(RECORD_LOG_REQUEST.fields.status, STATUS.FAILED);
      this.recordContext.setValue(RECORD_LOG_REQUEST.fields.enddate, new Date());

      this.recordContext = record.load({
        type: RECORD_LOG_REQUEST.type,
        id: this.recordContext.save()
      })
    }

    LogRequest.prototype.createFile = function (arrayData) {

      if (arrayData.length == 0) {
        log.debug('CreateFile.Error', 'there are not any line.');
        return
      }

      var arrayCsv = [
        ["Error Name", "Error Details", "Internal ID", "Entity", "Tax Number", "Document Type"]
      ];

      arrayData.forEach(function (line) {

        function replaceCharacters(text) {
          if (text.indexOf('"') > -1) {
            text = text.replace(/"/g, '""');
          }
          if (text.indexOf("'") > -1) {
            text = text.replace(/'/g, "''");
          }
          text = '"' + text + '"';
        }
        var error = line.error;
        replaceCharacters(error);
        var details = line.details;
        replaceCharacters(details);
        var id = line.id;
        replaceCharacters(id);
        var name = line.name;
        replaceCharacters(name);
        var number = line.number;
        replaceCharacters(number);
        var document = line.document;
        replaceCharacters(document);

        var row = [error, details, id, name, number, document];
        arrayCsv.push(row);
      })

      var csvErrorFile = file.create({
        'name': 'updateEntiy_response_' + this.recordContext.id + ".csv",
        'fileType': file.Type.CSV,
        'folder': -20
      });

      arrayCsv.forEach(function (line) {
        csvErrorFile.appendLine({
          value: line.join(",")
        })
      })

      this.recordContext.setValue(RECORD_LOG_REQUEST.fields.file, csvErrorFile.save())

    }

    return {
      getList: getList,
      openRequest: openRequest,
      executeRequest: executeRequest,
      getNextRequest: getNextRequest,
      executeTaskScheduled: executeTaskScheduled,
      getMapReduceInputs: getMapReduceInputs,
      getCurrentRequest: getCurrentRequest
    }

  });
