/**
 * @NApiVersion 2.1
 */
define([
  'N',
  '../Record/NF_Library_Records'
],

  function (
    N,
    { AUTOMATIC_SET_RECORD, AUTOMATIC_SET_LINE_RECORD }
  ) {


    function transform(value) {
      return value ? value : "@NONE@";
    }

    const { record, search, log, error, runtime } = N;

    class AutomaticSetManager {

      constructor(context) {

        let { from, to, location, department, class_, executionContext, subsidiary, documentType } = context;

        let resultList = [];

        let automaticSetSelected = null;

        let searchFilters = [];
        searchFilters.push({ name: 'isinactive', operator: 'is', values: ['F'] })
        searchFilters.push({ name: AUTOMATIC_SET_RECORD.fields.transactionTo, operator: 'anyof', values: [to] });
        searchFilters.push({ name: AUTOMATIC_SET_RECORD.fields.executionContext, operator: 'is', values: [executionContext] });
        searchFilters.push({ name: AUTOMATIC_SET_RECORD.fields.transactionFrom, operator: 'anyof', values: [transform(from)] });

     
        if (runtime.isFeatureInEffect('subsidiaries')) {
          searchFilters.push({ name: AUTOMATIC_SET_RECORD.fields.subsidiary, operator: 'anyof', values: [subsidiary] });
        }

        let searchColumns = [
          AUTOMATIC_SET_RECORD.fields.department,
          AUTOMATIC_SET_RECORD.fields.location,
          AUTOMATIC_SET_RECORD.fields.class,
          AUTOMATIC_SET_RECORD.fields.isDefault,
          AUTOMATIC_SET_RECORD.fields.documentType
        ];

        let searchDefaultFilters = searchFilters.slice(0);
        searchDefaultFilters.push({ name: AUTOMATIC_SET_RECORD.fields.isDefault, operator: 'is', values: ['T'] })

        search.create({
          type: AUTOMATIC_SET_RECORD.type,
          columns: searchColumns,
          filters: searchDefaultFilters
        }).run().each(node => {
          automaticSetSelected = node.id;
          return false;
        })

        let searchCategoryFilters = searchFilters.slice(0);
        searchCategoryFilters.push({ name: AUTOMATIC_SET_RECORD.fields.department, operator: 'anyof', values: [transform(department)] })
        searchCategoryFilters.push({ name: AUTOMATIC_SET_RECORD.fields.location, operator: 'anyof', values: [transform(location)] })
        searchCategoryFilters.push({ name: AUTOMATIC_SET_RECORD.fields.class, operator: 'anyof', values: [transform(class_)] })
        searchCategoryFilters.push({ name: AUTOMATIC_SET_RECORD.fields.documentType, operator: 'anyof', values: [transform(documentType)] })

        log.debug('searchCategoryFilters', searchCategoryFilters)

        search.create({
          type: AUTOMATIC_SET_RECORD.type,
          columns: searchColumns,
          filters: searchCategoryFilters
        }).run().each(node => {
          automaticSetSelected = node.id;
          return false;
        })

        if (!automaticSetSelected) {
          throw error.create({
            name: 'executionContextNotFound',
            message: `The "${executionContext}" has not configured any Automatic Set.`,
            notifyOff: false
          })
        }

        this.automatic = automaticSetSelected;
        log.debug('Selected Atomatic Set', this.automatic);
      }

      getConfiguration() {

        let data = [];

        let automaticSetRecord = record.load({ type: AUTOMATIC_SET_RECORD.type, id: this.automatic });

        let lineCount = automaticSetRecord.getLineCount(AUTOMATIC_SET_RECORD.list.lines);

        for (var i = 0; i < lineCount; i++) {

          data.push({
            field: automaticSetRecord.getSublistValue(AUTOMATIC_SET_RECORD.list.lines, AUTOMATIC_SET_LINE_RECORD.fields.field, i),
            value: automaticSetRecord.getSublistValue(AUTOMATIC_SET_RECORD.list.lines, AUTOMATIC_SET_LINE_RECORD.fields.value, i)
          });

        }
        return data;
      }

    }


    return AutomaticSetManager

  });
